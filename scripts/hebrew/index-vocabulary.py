"""Generate book frequencies, reading requirements, and attested morphemes."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import unicodedata

from morphemes import affixes

DATA = Path(__file__).resolve().parents[2] / 'data/hebrew'


def read(relative):
    return json.loads((DATA / relative).read_text(encoding='utf-8'))


def save(relative, value):
    (DATA / relative).write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


def build():
    lexicon = {e['id']: e for e in read('vocabulary/strong-pt.json')['entries']}
    grammar = affixes()
    entries = lexicon | grammar
    books = []
    totals = Counter()
    attested = defaultdict(dict)
    for book in read('reading/books.json'):
        counts = Counter()
        verses = []
        for chapter, rows in read('reading/books/' + book['id'] + '.json').items():
            for row in rows:
                required = set()
                count = 0
                ref = '.'.join((book['id'], chapter, row['number']))
                for token in row['tokens']:
                    if 'parts' not in token:
                        assert 'codes' not in token, (ref, token)
                        continue
                    count += 1
                    for surface, morph, identifier, _, *aug in token['parts']:
                        assert identifier in entries, (ref, identifier)
                        counts[identifier] += 1
                        required.add(identifier)
                        if identifier in grammar:
                            form = ''.join(c for c in unicodedata.normalize('NFC', surface)
                                           if not '\u0591' <= c <= '\u05af')
                            key = (form or entries[identifier]['lemma'], morph)
                            item = attested[identifier].setdefault(key, [key[0], morph, 0, ref])
                            item[2] += 1
                verses.append([int(chapter), int(row['number']), sorted(required), count])
        totals.update(counts)
        books.append({**book, 'counts': list(counts.items()), 'verses': verses})
    assert len(books) == 39 and sum(len(b['verses']) for b in books) == 23213
    assert all(tokens and required for book in books for _, _, required, tokens in book['verses'])
    save('vocabulary/morphemes.json', [entry for identifier, entry in grammar.items() if identifier in attested])
    save('vocabulary/forms/morphemes.json', {
        identifier: sorted(forms.values(), key=lambda row: -row[2]) for identifier, forms in attested.items()
    })
    save('vocabulary/corpus.json', books)
    ids = sorted(set(lexicon) | (set(grammar) & set(attested)))
    save('vocabulary/frequencies.json', {
        'entries': {identifier: totals[identifier] for identifier in ids},
        'books': [{'id': book['id'], 'name': book['name']} for book in books],
    })


if __name__ == '__main__':
    build()
