"""Join Strong, LexicalIndex/AugIndex and BDB without collapsing homographs."""
from collections import defaultdict
from pathlib import Path
import json
import re
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'fontes-locais/hebrew/HebrewLexicon-master'
OUTPUT = ROOT / 'data/hebrew/vocabulary/senses'


def parse(filename, tag):
    return ET.parse(SOURCE / (filename + '.xml')).findall('.//{*}' + tag)


def text(node):
    return ' '.join(''.join(node.itertext()).split()) if node is not None else ''


def key(value):
    return ' '.join(re.findall(r'[a-z0-9]+', value.casefold()))


def glosses(node):
    return list(dict.fromkeys(text(part) for part in node.findall('.//{*}def') if text(part)))


def build():
    strong = {entry.attrib['id']: entry for entry in parse('HebrewStrong', 'entry')}
    bdb = {entry.attrib['id']: entry for entry in parse('BrownDriverBriggs', 'entry')}
    index = {entry.attrib['id']: entry for entry in parse('LexicalIndex', 'entry')}
    aliases = defaultdict(lambda: defaultdict(set))
    for lexid, entry in index.items():
        numbers = entry.find('{*}xref').get('strong', '')
        for number in re.findall(r'\d+', numbers):
            identifier = 'H'+number
            if identifier in strong:
                aliases[identifier][lexid].add(number)
    for node in parse('AugIndex', 'w'):
        aug = node.attrib['aug']
        match = re.match(r'\d+', aug)
        if match and node.text in index and 'H'+match[0] in strong:
            aliases['H'+match[0]][node.text].add(aug)
    rows = defaultdict(dict)
    for identifier, entry in strong.items():
        meaning = entry.find('{*}meaning')
        usage = text(entry.find('{*}usage'))
        definition = text(meaning)
        comparison = {key(value) for value in [definition, *glosses(entry), *usage.split(',')]}
        alternatives = []
        for lexid, codes in aliases[identifier].items():
            group = index[lexid]
            word = group.find('{*}w')
            ref = group.find('{*}xref').get('bdb', '')
            bdb_entry = bdb.get(ref)
            index_gloss = text(group.find('{*}def'))
            senses = list(dict.fromkeys(([index_gloss] if index_gloss else []) +
                                       (glosses(bdb_entry) if bdb_entry is not None else [])))
            alternatives.append(dict(lemma=text(word), transliteration=word.get('xlit', ''),
                                     bdb=ref, codes=sorted(codes),
                                     shared=[s for s in senses if key(s) in comparison],
                                     additional=[s for s in senses if key(s) not in comparison]))
        rows[int(identifier[1:]) % 64][identifier] = dict(
            definition=definition, usage=usage, alternatives=alternatives)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for bucket, records in rows.items():
        (OUTPUT / f'{bucket}.json').write_text(
            json.dumps(records, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{len(strong)} Strong; {sum(bool(a) for a in aliases.values())} com índice lexical')


if __name__ == '__main__':
    build()
