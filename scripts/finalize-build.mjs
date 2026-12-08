import {copyFileSync,cpSync,existsSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const output=new URL('../dist/bearkhe/',import.meta.url);
const browser=new URL('browser/',output);
assert(existsSync(new URL('index.html',browser)),'Angular build is missing');
copyFileSync(new URL('3rdpartylicenses.txt',output),new URL('3rdpartylicenses.txt',browser));
const html=readFileSync(new URL('index.html',browser),'utf8');
assert(html.includes('koine-app'),'Build does not bootstrap the Angular component');
assert(!html.includes('./app.js'),'Build still references the legacy renderer');
console.log('Angular production artifact and dependency licenses verified.');
const reading=JSON.parse(readFileSync(new URL('data/greek/reading/index.json',browser),'utf8'));
assert.equal(reading.books.length,27,'Reading index must contain 27 books');
const bookVocabulary=JSON.parse(readFileSync(new URL('data/greek/reading/vocabulary-books.json',browser),'utf8'));
assert.equal(bookVocabulary.books.length,27,'Book vocabulary asset must contain 27 books');
for(const book of reading.books){
 const data=JSON.parse(readFileSync(new URL(`data/greek/reading/${book.id}.json`,browser),'utf8'));
 assert.equal(data.id,book.id);
 assert.equal(data.verses.length,book.verses.length);
 for (const [i,verse] of data.verses.entries()) {
  const ref=book.verses[i];
  if (!ref.aligned) continue;
  assert.equal(verse.lemmaIds.length,verse.text.trim().split(/\s+/u).length);
  assert.equal(verse.morphologyIds.length,verse.lemmaIds.length);
  assert(verse.morphologyIds.every((id,position)=>id===null
    ? verse.lemmaIds[position]===null
    : Number.isInteger(id)&&Array.isArray(data.morphology[id])&&data.morphology[id].length===10));
  const ids=new Set(verse.lemmaIds);
  assert(ref.requires.every(id=>ids.has(id)), 'Displayed lemmas must include all required vocabulary');
 }
}
assert(!existsSync(new URL('fontes-locais/',browser)),'Private local sources must not be published');
assert(!existsSync(new URL('tmp/',browser)),'Audit reports must not be published');
console.log('Reading assets verified; local sources and audit reports excluded.');
const forms=JSON.parse(readFileSync(new URL('data/greek/vocabulary/forms/0.json',browser),'utf8'));
assert.equal(forms.version,1,'Word forms assets must be included');

const hebrewAsset = file => new URL('data/hebrew/' + file, browser);
const readHebrew = file => JSON.parse(readFileSync(hebrewAsset(file), 'utf8'));
const hebrewBooks = readHebrew('reading/books.json');
const corpus = new Map(readHebrew('vocabulary/corpus.json').map(book => [book.id, book]));
const frequencies = readHebrew('vocabulary/frequencies.json');
const corpusFrequencies = new Map();
const lexicon = readHebrew('vocabulary/strong-pt.json').entries;
const morphemes = readHebrew('vocabulary/morphemes.json');
const hebrewIds = new Set([...lexicon, ...morphemes].map(entry => entry.id));
assert.equal(hebrewIds.size, lexicon.length + morphemes.length, 'Duplicate Hebrew vocabulary ID');
assert.equal(hebrewBooks.length, 39, 'Hebrew reading index must contain 39 books');
assert.equal(corpus.size, hebrewBooks.length, 'Hebrew vocabulary and reader book counts differ');
assert.deepEqual(frequencies.books, hebrewBooks.map(({id,name})=>({id,name})), 'Hebrew book choices differ from the reader');
for (const book of hebrewBooks) {
 const indexed = corpus.get(book.id);
 assert(indexed, 'Missing Hebrew vocabulary index for ' + book.id);
 for (const [id,count] of indexed.counts) corpusFrequencies.set(id,(corpusFrequencies.get(id)??0)+count);
 const chapters = readHebrew('reading/books/' + book.id + '.json');
 const verses = Object.entries(chapters).flatMap(([chapter, rows]) => rows.map(verse => [Number(chapter), verse]));
 assert.equal(verses.length, indexed.verses.length, 'Hebrew chapter and vocabulary index differ in ' + book.id);
 for (const [position, [chapter, verse]] of verses.entries()) {
  const [indexedChapter, indexedNumber, required, tokenCount] = indexed.verses[position];
  const marked = verse.tokens.filter(token => token.parts?.length);
  const ids = [...new Set(marked.flatMap(token => token.parts.map(part => part[2])))].sort();
  const reference = book.id + ' ' + chapter + ':' + verse.number;
  assert.equal(chapter, indexedChapter, reference);
  assert.equal(Number(verse.number), indexedNumber, reference);
  assert.equal(marked.length, tokenCount, reference);
  assert(required.length && required.every(id => hebrewIds.has(id)), 'Invalid Hebrew dependencies in ' + reference);
  assert.deepEqual(ids, [...required].sort(), reference);
 }
}
assert.equal(Object.keys(frequencies.entries).length,hebrewIds.size,'Hebrew frequency index has missing or extra IDs');
for (const id of hebrewIds) assert.equal(frequencies.entries[id],corpusFrequencies.get(id)??0,'Invalid Hebrew frequency for '+id);
for (let bucket = 0; bucket < 64; bucket++) {
 assert(existsSync(hebrewAsset('vocabulary/forms/' + bucket + '.json')), 'Missing Hebrew forms bucket ' + bucket);
 assert(existsSync(hebrewAsset('vocabulary/senses/' + bucket + '.json')), 'Missing Hebrew senses bucket ' + bucket);
}
assert(existsSync(hebrewAsset('vocabulary/forms/morphemes.json')), 'Missing Hebrew morpheme forms');
assert(!existsSync(hebrewAsset('reading/source/')), 'Intermediate Hebrew text must not be published');
assert(!existsSync(hebrewAsset('vocabulary/strong-source.json')), 'Intermediate Hebrew lexicon must not be published');
console.log('Hebrew reading and vocabulary assets verified.');

// Old tabs can still request the pre-Bearkhe URLs after a Pages deployment.
for (const area of ['morphology','syntax','vocabulary','semantics']) {
  const oldLesson = area === 'vocabulary' ? 'vocabulary-lessons' : area;
  copyFileSync(new URL('data/greek/lessons/' + area + '.json',browser), new URL('data/' + oldLesson + '.json',browser));
  copyFileSync(new URL('data/greek/articles/' + area + '.json',browser), new URL('data/articles-' + area + '.json',browser));
}
copyFileSync(new URL('data/greek/vocabulary/entries.json',browser),new URL('data/vocabulary.json',browser));
cpSync(new URL('data/greek/reading/',browser),new URL('data/reading/',browser),{recursive:true});
cpSync(new URL('data/greek/vocabulary/forms/',browser),new URL('data/word-forms/',browser),{recursive:true});
