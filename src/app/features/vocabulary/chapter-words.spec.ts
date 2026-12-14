import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import type {CorpusBook} from '../../languages/hebrew/hebrew-corpus';
import type {BookWord, VocabularyBook} from './book-vocabulary.service';
import {greekChapters, hebrewChapters} from './chapter-words';

function read(path: string) {
  return JSON.parse(readFileSync('data/' + path + '.json', 'utf8'));
}

function totals(chapters: Map<number, BookWord[]>) {
  const counts = new Map<string, number>();
  for (const words of chapters.values()) {
    for (const word of words) counts.set(word.id, (counts.get(word.id) ?? 0) + word.frequency);
  }
  return [...counts];
}

describe('Vocabulário por capítulo', () => {
  it('recompõe as frequências e a ordem de aparição nos 27 livros do NT, incluindo nomes próprios', () => {
    const books: VocabularyBook[] = read('greek/reading/vocabulary-books').books;
    expect(books).toHaveLength(27);
    let count = 0;
    for (const book of books) {
      const chapters = greekChapters(read('greek/reading/' + book.id), book);
      count += chapters.size;
      assert.deepEqual(totals(chapters), book.words.map(word => [word.id, word.frequency]));
      if (book.id === 'MAT') {
        const first = chapters.get(1)!;
        expect(first).toHaveLength(130);
        expect(first.reduce((n, word) => n + word.frequency, 0)).toBe(436);
        expect(first[2]).toEqual({id: 'v-2fba613a4f82', frequency: 5, first: 3});
        expect(chapters.get(2)![0]).toEqual({id: 'v-677c5918c8ff', frequency: 69, first: 1});
      }
    }
    expect(count).toBe(260);
  });

  it('recompõe as contagens dos 39 livros hebraicos com prefixos, sufixos e variantes', () => {
    const books: CorpusBook[] = read('hebrew/vocabulary/corpus');
    expect(books).toHaveLength(39);
    let count = 0;
    for (const {id, name, counts, chapters: expected} of books) {
      const words = counts.map(([id, frequency], i) => ({id, frequency, first: i + 1}));
      const chapters = hebrewChapters(read('hebrew/reading/books/' + id), {id, name, words});
      count += chapters.size;
      expect([...chapters.keys()]).toEqual(expected.map(Number));
      assert.deepEqual(totals(chapters), counts);
      if (id === 'Gen') {
        const first = chapters.get(1)!;
        expect(first).toHaveLength(107);
        expect(first.reduce((n, word) => n + word.frequency, 0)).toBe(701);
        expect(first[0]).toEqual({id: 'M-b', frequency: 24, first: 1});
        expect(first[1]).toEqual({id: 'H7225', frequency: 1, first: 2});
        expect(chapters.get(2)![0]).toEqual({id: 'M-c', frequency: 61, first: 1});
      }
    }
    expect(count).toBe(929);
  });

  it('rejeita arquivos de outro livro, faltas, excessos e capítulos fora de sequência', () => {
    const book = {id: 'MAT', name: 'Mateus', words: [{id: 'a', frequency: 2, first: 1}]};
    const one = {chapter: 1, verse: 1, lemmaIds: ['a']};
    const text = {version: 1, id: 'MAT', verses: [one, {...one, chapter: 2}]};
    expect(() => greekChapters({...text, id: 'MRK'}, book)).toThrow();
    expect(() => greekChapters({...text, verses: [one]}, book)).toThrow();
    expect(() => greekChapters({...text, verses: [one, {...one, chapter: 3}]}, book)).toThrow();
    expect(() => greekChapters({...text, verses: [one, one]}, book)).toThrow();
    expect(() => greekChapters({...text, verses: [{...one, lemmaIds: ['a', 'a', 'a']}]}, book)).toThrow();
    const row = {number: '1', tokens: [{parts: [['א', '', 'a', 'base']]}]};
    expect(() => hebrewChapters({1: [row], 2: []}, book)).toThrow();
    expect(() => hebrewChapters({1: [row], 3: [row]}, book)).toThrow();
    expect(() => hebrewChapters({1: [row], 2: [{...row, tokens: [{parts: [['ב', '', 'b']]}]}]}, book)).toThrow();
  });
});
