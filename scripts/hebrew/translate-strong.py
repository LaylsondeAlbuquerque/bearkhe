"""Translate Strong locally with the Argos en_pt 1.9 model (ctranslate2, sentencepiece)."""
import argparse
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

import ctranslate2
import sentencepiece as spm

ROOT = Path(__file__).resolve().parents[2]
XML = ROOT / 'fontes-locais/hebrew/HebrewLexicon-master/HebrewStrong.xml'
OUTPUT = ROOT / 'data/hebrew/vocabulary/strong-pt.json'
LANG = '{http://www.w3.org/XML/1998/namespace}lang'


def field(entry, key):
    node = entry.find('{*}' + key)
    return ' '.join(''.join(node.itertext()).split()) if node is not None else ''


def main(model):
    entries = list(ET.parse(XML).getroot())
    glosses = {}
    records = []
    for entry in entries:
        sid = entry.attrib['id']
        word = entry.find('{*}w')
        original = field(entry, 'meaning')
        basis = 'meaning'
        if not original:
            original = field(entry, 'usage')
            basis = 'usage'
        if not original:
            original = field(entry, 'source')
            basis = 'source'
        assert original, sid
        glosses[original] = None
        records.append(dict(id=sid, lemma=word.text, language=word.get(LANG), pos=word.get('pos'),
                            sourceField=basis, english=original))
    processor = spm.SentencePieceProcessor(model_file=str(model / 'sentencepiece.model'))
    translator = ctranslate2.Translator(str(model / 'model'), device='cpu', compute_type='int8',
                                        inter_threads=2, intra_threads=3)
    cache = model.parent / 'translations.jsonl'
    if cache.exists():
        for line in cache.read_text(encoding='utf-8').splitlines():
            src, dst = json.loads(line)
            if src in glosses:
                glosses[src] = dst
    todo = sorted((s for s, v in glosses.items() if not v), key=len)
    with cache.open('a', encoding='utf-8') as stream:
        for i in range(0, len(todo), 96):
            batch = todo[i:i+96]
            tokens = processor.encode(batch, out_type=str)
            results = translator.translate_batch(tokens, beam_size=2, max_batch_size=32, max_input_length=0,
                                                 max_decoding_length=384)
            for src, result in zip(batch, results, strict=True):
                pt = processor.decode(result.hypotheses[0]).strip()
                if not pt:
                    raise ValueError(src)
                glosses[src] = pt
                stream.write(json.dumps([src, pt], ensure_ascii=False) + '\n')
            stream.flush()
            if i % 960 == 0:
                print(f'{i+len(batch)}/{len(todo)}', flush=True)
    for record in records:
        record['pt'] = ' '.join(glosses[record['english']].replace('▁', ' ').split())
        brief = {'I':'eu', 'we':'nós', 'ye':'vós', 'so':'assim', 'Oh!':'Oh!', 'not':'não', 'God':'Deus', 'lo!':'eis!', 'father.':'pai', 'fruit.':'fruto'}
        if record['english'] in brief:
            record['pt'] = brief[record['english']]
    overrides = {'H1':'Pai, em sentido imediato de genitor ou, por extensão, de antepassado.',
                 'H2':'Pai.', 'H3':'Planta verde.', 'H4':'Fruto.'}
    overrides.update(json.loads(Path(__file__).with_name('strong-pt-revisions.json').read_text(encoding='utf-8')))
    for record in records:
        if record['id'] in overrides:
            record['pt'] = overrides[record['id']]
    assert len(records) == len({r['id'] for r in records}) == 8674
    assert all(r['pt'] for r in records)
    data = dict(source='Open Scriptures Hebrew Bible Project, HebrewStrong.xml',
                url='https://github.com/openscriptures/HebrewLexicon', license='CC BY 4.0',
                sha256=hashlib.sha256(XML.read_bytes()).hexdigest(), status='Tradução preliminar para revisão',
                method='Argos en_pt 1.9, com ajustes editoriais. Campo meaning, com usage ou source indicados quando ausente.',
                entries=records)
    tmp = OUTPUT.with_suffix('.tmp')
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')
    tmp.replace(OUTPUT)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('model', type=Path)
    main(parser.parse_args().model)
