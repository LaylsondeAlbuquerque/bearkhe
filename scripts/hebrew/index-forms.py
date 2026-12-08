"""Index attested written and qere forms as spelled in the OSHB verse export."""
from collections import defaultdict
import json
from pathlib import Path
import re
import unicodedata
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[2] / 'data/hebrew'
books = json.loads((ROOT / 'reading/books.json').read_text(encoding='utf8'))
groups = defaultdict(dict)
for book in books:
    data = json.loads((ROOT / 'reading/source' / (book['id']+'.json')).read_text(encoding='utf8'))
    for verse in data['verses']:
        node = ET.fromstring(verse['osis'])
        for word in node.findall('{*}w') + node.findall("{*}note/{*}rdg[@type='x-qere']/{*}w"):
            surface = ''.join(c for c in unicodedata.normalize('NFC',''.join(word.itertext()))
                              if c != '/' and not '\u0591' <= c <= '\u05af')
            morphology = word.get('morph','')
            for code in set(word.get('lemma','').split('/')):
                match = re.fullmatch(r'(\d+)(?:\s*[a-z])?\+?',code)
                if not match:
                    continue
                forms = groups[int(match[1])]
                key = (surface,morphology)
                form = forms.setdefault(key,[surface,morphology,0,verse['ref']])
                form[2] += 1
out = ROOT / 'vocabulary/forms'
out.mkdir(exist_ok=True)
for bucket in range(64):
    rows = {'H'+str(n): sorted(forms.values(),key=lambda f:-f[2]) for n,forms in groups.items() if n%64 == bucket}
    (out / f'{bucket}.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')),encoding='utf8')
