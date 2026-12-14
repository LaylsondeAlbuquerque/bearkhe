import type {Verse} from '../../languages/hebrew/hebrew-data';
import type {VerseText} from '../bible-reading/nt-reading.service';
import type {BookWord, VocabularyBook} from './book-vocabulary.service';

type VerseWords = Pick<VerseText, 'chapter' | 'verse' | 'lemmaIds'>;

function invalid(): never {
  throw new Error('Os capítulos não correspondem ao vocabulário deste livro.');
}

function groupChapters(verses: Iterable<VerseWords>, book: VocabularyBook): Map<number, BookWord[]> {
  const chapters = new Map<number, BookWord[]>();
  const remaining = new Map(book.words.map(word => [word.id, word.frequency]));
  const seen = new Map<string, BookWord>();
  let position = 0;
  let previous = 0;
  for (const {chapter, verse, lemmaIds} of verses) {
    if (!chapter || chapter !== chapters.size) {
      if (chapter !== chapters.size + 1 || verse !== 1) invalid();
      chapters.set(chapter, []);
      seen.clear();
      position = previous = 0;
    }
    // A numeração do NT tem lacunas legítimas, mas não se repete nem retrocede.
    if (!Number.isSafeInteger(verse) || verse <= previous || !Array.isArray(lemmaIds) || !lemmaIds.length) invalid();
    previous = verse;
    const words = chapters.get(chapter)!;
    for (const id of lemmaIds) {
      if (id === null) continue;
      const count = remaining.get(id);
      if (!count) invalid();
      remaining.set(id, count - 1);
      position++;
      const word = seen.get(id);
      if (word) word.frequency++;
      else {
        const entry = {id, first: position, frequency: 1};
        words.push(entry);
        seen.set(id, entry);
      }
    }
    if (!words.length) invalid();
  }
  if (!chapters.size || [...remaining.values()].some(n => n !== 0)) invalid();
  return chapters;
}

export function greekChapters(data: unknown, book: VocabularyBook): Map<number, BookWord[]> {
  const text = data as {version: number; id: string; verses: VerseText[]};
  if (text?.version !== 1 || text.id !== book.id || !Array.isArray(text.verses)) invalid();
  return groupChapters(text.verses, book);
}

function* hebrewVerses(data: unknown): Iterable<VerseWords> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) invalid();
  for (const [chapter, verses] of Object.entries(data as Record<string, Verse[]>)) {
    if (!/^[1-9]\d*$/.test(chapter) || !Array.isArray(verses) || !verses.length) invalid();
    for (const verse of verses) {
      if (!Array.isArray(verse?.tokens)) invalid();
      const lemmaIds: string[] = [];
      // Contar todas as partes de cada leitura, inclusive afixos e variantes qere.
      for (const token of verse.tokens) {
        if (!token.parts && !token.codes) continue;
        if (!Array.isArray(token.parts) || !token.parts.length) invalid();
        for (const part of token.parts) {
          if (!Array.isArray(part) || typeof part[2] !== 'string') invalid();
          lemmaIds.push(part[2]);
        }
      }
      yield {chapter: Number(chapter), verse: Number(verse.number), lemmaIds};
    }
  }
}

export function hebrewChapters(data: unknown, book: VocabularyBook): Map<number, BookWord[]> {
  return groupChapters(hebrewVerses(data), book);
}
