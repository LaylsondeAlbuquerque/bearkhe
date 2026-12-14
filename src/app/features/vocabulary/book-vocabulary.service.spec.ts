import {afterEach,describe,it,expect,vi} from 'vitest';
import {TestBed} from '@angular/core/testing';
import {readFileSync} from 'node:fs';
import {BookVocabularyService,orderBookWords,validateBookVocabulary} from './book-vocabulary.service';
import {ContentService} from '../../content/content.service';

describe('Vocabulário por livro',()=>{
  afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();localStorage.clear();TestBed.resetTestingModule();});
  it('atualiza um repertório antigo ao carregar os livros',async()=>{
    const vocabulary=JSON.parse(readFileSync(`${process.cwd()}/data/greek/vocabulary/entries.json`,'utf8'));
    const raw=JSON.parse(readFileSync(`${process.cwd()}/data/greek/reading/vocabulary-books.json`,'utf8'));
    const content={vocabulary:{entries:[] as {id:string}[]},refreshVocabulary:vi.fn(async()=>{content.vocabulary=vocabulary;})};
    TestBed.configureTestingModule({providers:[{provide:ContentService,useValue:content}]});
    const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>raw});vi.stubGlobal('fetch',fetcher);
    const service=TestBed.inject(BookVocabularyService);await service.load();
    expect(service.error()).toBe('');expect(service.books()).toHaveLength(27);
    expect(content.refreshVocabulary).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][1]).toEqual({cache:'no-cache'});
  });
  it('orders by frequency within the book, with first appearance as a stable tie-break',()=>{
    const book={id:'MAT',name:'Mateus',words:[{id:'a',frequency:1,first:1},{id:'b',frequency:8,first:3},{id:'c',frequency:8,first:2}]};
    expect(orderBookWords(book,'frequency').map(w=>w.id)).toEqual(['c','b','a']);
    expect(orderBookWords(book,'appearance').map(w=>w.id)).toEqual(['a','c','b']);
    expect(book.words.map(w=>w.id)).toEqual(['a','b','c']);
  });
  it('accounts for all actual NT occurrences including proper names, once per lemma per book',()=>{
    const vocabulary=JSON.parse(readFileSync(`${process.cwd()}/data/greek/vocabulary/entries.json`,'utf8'));
    const raw=JSON.parse(readFileSync(`${process.cwd()}/data/greek/reading/vocabulary-books.json`,'utf8'));
    const ids=new Set<string>(vocabulary.entries.map((w:{id:string})=>w.id));
    const books=validateBookVocabulary(raw,ids);
    const counts=new Map<string,number>();
    for(const b of books)for(const w of b.words)counts.set(w.id,(counts.get(w.id)||0)+w.frequency);
    expect([...counts.values()].reduce((a,b)=>a+b,0)).toBe(137741);
    for(const word of vocabulary.entries)expect(counts.get(word.id)||0).toBe(word.frequency);
    const jesus=vocabulary.entries.find((w:{lemma:string})=>w.lemma==='Ἰησοῦς');
    expect(books[0].words.some(w=>w.id===jesus.id)).toBe(true);
    raw.books[0].words[0].id='unknown';
    expect(()=>validateBookVocabulary(raw,ids)).toThrow();
  });

  it('lembra cada livro, recupera a seleção depois de recarregar e permite voltar a todos', async () => {
    localStorage.clear();
    const book = {id: 'JHN', name: 'João', words: [{id: 'a', first: 1, frequency: 2}]};
    const other = {...book, id: 'MRK', name: 'Marcos'};
    const chapter = {chapter: 1, verse: 1, lemmaIds: ['a']};
    const fetcher = vi.fn(async (url: URL) => ({ok: true, json: async () => ({
      version: 1, id: url.pathname.includes('JHN') ? 'JHN' : 'MRK', verses: [chapter, {...chapter, chapter: 2}]
    })}));
    vi.stubGlobal('fetch', fetcher);
    const open = () => TestBed.runInInjectionContext(() => new BookVocabularyService());
    const first = open();
    await first.loadChapters(book);
    first.selectChapter(book.id, 2);
    await first.loadChapters(other);
    expect(first.chapters().get(other.id)?.selected).toBe(0);
    expect(first.chapters().get(book.id)?.selected).toBe(2);
    const second = open();
    second.books.set([book]);
    fetcher.mockRejectedValueOnce(new Error('offline'));
    await second.loadChapters(book);
    expect(second.chapters().get(book.id)).toMatchObject({selected: 2, status: 'error'});
    expect(second.scope(book.id, 2)).toBeUndefined();
    expect(second.scope(book.id, 0)).toBe(book);
    await second.loadChapters(book);
    expect(second.chapters().get(book.id)).toMatchObject({selected: 2, status: 'ready'});
    second.selectChapter(book.id, 0);
    const third = open();
    await third.loadChapters(book);
    expect(third.chapters().get(book.id)?.selected).toBe(0);
  });

  it('limita a preferência ao idioma e aos capítulos válidos e tolera armazenamento indisponível', async () => {
    localStorage.clear();
    const content = {hebrew: true};
    TestBed.configureTestingModule({providers: [{provide: ContentService, useValue: content}]});
    const book = {id: 'Gen', name: 'Gênesis', words: [{id: 'a', first: 1, frequency: 1}]};
    const data = {1: [{number: '1', tokens: [{parts: [['א', '', 'a', 'base']]}]}]};
    const fetcher = vi.fn().mockResolvedValue({ok: true, json: async () => data});
    vi.stubGlobal('fetch', fetcher);
    const first = TestBed.inject(BookVocabularyService);
    await first.loadChapters(book);
    expect(fetcher.mock.calls[0][0].pathname).toContain('/data/hebrew/reading/books/Gen.json');
    first.selectChapter(book.id, 1);
    const key = Object.keys(localStorage).find(k => k.startsWith('hebrew-vocabulary-chapter-v1:'))!;
    expect(localStorage.getItem(key)).toBe('1');
    localStorage.setItem(key, '99');
    const second = TestBed.runInInjectionContext(() => new BookVocabularyService());
    await second.loadChapters(book);
    expect(second.chapters().get(book.id)?.selected).toBe(0);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {throw Error('blocked');});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {throw Error('blocked');});
    const third = TestBed.runInInjectionContext(() => new BookVocabularyService());
    await third.loadChapters(book);
    third.selectChapter(book.id, 1);
    expect(third.chapters().get(book.id)?.selected).toBe(1);
  });
});
