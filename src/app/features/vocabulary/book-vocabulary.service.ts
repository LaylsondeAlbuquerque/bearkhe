import {greek} from '../../languages/greek/greek';
import {Injectable,inject,signal} from '@angular/core';
import {ContentService,VocabularyMismatchError} from '../../content/content.service';
import {Word} from '../../content/models';
import {studyStorageKey} from '../../shared/study-storage-key';
import {greekChapters, hebrewChapters} from './chapter-words';

interface ChapterData {
  status: 'loading' | 'ready' | 'error';
  selected: number;
  words: Map<number, BookWord[]>;
}

export type BookWordOrder='frequency'|'appearance';
export interface BookWord {id:string;frequency:number;first:number}
export interface VocabularyBook {id:string;name:string;words:BookWord[]}
export function orderBookWords(book:VocabularyBook,order:BookWordOrder):BookWord[]{
  return [...book.words].sort(order==='appearance'?(a,b)=>a.first-b.first:(a,b)=>b.frequency-a.frequency||a.first-b.first);
}
export function validateBookVocabulary(value:unknown,valid:ReadonlySet<string>):VocabularyBook[]{
  const data=value as {version:number;books:VocabularyBook[]};
  if(data?.version!==1||!Array.isArray(data.books)||data.books.length!==27)throw Error('Índice de vocabulário por livro inválido.');
  const codes=new Set<string>();
  for(const book of data.books){
    if(!/^[A-Z0-9]{3}$/.test(book.id)||codes.has(book.id)||typeof book.name!=='string'||!book.name||!Array.isArray(book.words)||!book.words.length)throw Error('Livro inválido.');
    codes.add(book.id);const ids=new Set<string>(),positions=new Set<number>();
    for(const word of book.words){
      if(typeof word.id!=='string'||ids.has(word.id)||!Number.isSafeInteger(word.frequency)||word.frequency<1||!Number.isSafeInteger(word.first)||word.first<1||positions.has(word.first))throw Error('Vocábulo inválido no livro.');
      if(!valid.has(word.id))throw new VocabularyMismatchError();
      ids.add(word.id);positions.add(word.first);
    }
  }
  return data.books;
}
@Injectable({providedIn:'root'})
export class BookVocabularyService {
  private readonly content=inject(ContentService);
  readonly books=signal<VocabularyBook[]>([]);
  readonly loading=signal(false);
  readonly error=signal('');
  private request?:Promise<void>;
  options(): Pick<VocabularyBook,'id'|'name'>[] { return this.books(); }
  load():Promise<void>{
    if(this.books().length)return Promise.resolve();
    return this.request??=this.loadBooks();
  }
  private async loadBooks(){
    this.loading.set(true);this.error.set('');
    try{this.books.set(await this.fetchBooks());}
    catch{this.error.set('Não foi possível carregar o vocabulário por livro. Confira a conexão e tente novamente.');}
    finally{this.loading.set(false);this.request=undefined;}
  }
  protected async fetchBooks(): Promise<VocabularyBook[]> {
    const response=await fetch(new URL(greek.reading + '/vocabulary-books.json',document.baseURI),{cache:'no-cache'});
    if(!response.ok)throw Error('Falha ao carregar os livros.');
    const data=await response.json();
    const valid=()=>new Set(this.content.vocabulary.entries.map(w=>w.id));
    try{return validateBookVocabulary(data,valid());}
    catch(error){
      if(!(error instanceof VocabularyMismatchError))throw error;
      await this.content.refreshVocabulary();
      return validateBookVocabulary(data,valid());
    }
  }
  // Fetch the selected book only. Keep its compact counts instead of retaining the full text.
  private readonly chapterData = signal(new Map<string, ChapterData>());
  readonly chapters = this.chapterData.asReadonly();

  private chapterKey(id: string) {
    return studyStorageKey(this.content.hebrew ? 'hebrew-vocabulary-chapter-v1' : 'koine-vocabulary-chapter-v1', ':' + id);
  }

  private savedChapter(id: string): number {
    try {
      const saved = Number(localStorage.getItem(this.chapterKey(id)));
      return Number.isSafeInteger(saved) && saved > 0 && saved <= 150 ? saved : 0;
    } catch { return 0; }
  }

  selectChapter(id: string, chapter: number) {
    const current = this.chapters().get(id);
    if (!current || (chapter !== 0 && !current.words.has(chapter))) return;
    this.chapterData.update(all => new Map(all).set(id, {...current, selected: chapter}));
    try { localStorage.setItem(this.chapterKey(id), String(chapter)); }
    catch { /* The current selection still works without browser storage. */ }
  }

  async loadChapters(book: VocabularyBook) {
    const {id} = book;
    const previous = this.chapters().get(id);
    if (previous && previous.status !== 'error') return;
    const selected = previous?.selected ?? this.savedChapter(id);
    this.chapterData.update(all => new Map(all).set(id, {selected, status: 'loading', words: new Map()}));
    try {
      const path = this.content.hebrew ? 'data/hebrew/reading/books/' : greek.reading + '/';
      const response = await fetch(new URL(path + encodeURIComponent(id) + '.json', document.baseURI), {cache: 'no-cache'});
      if (!response.ok) throw Error('Falha ao carregar os capítulos.');
      const parse = this.content.hebrew ? hebrewChapters : greekChapters;
      const words = parse(await response.json(), book);
      this.chapterData.update(all => {
        const chapter = all.get(id)!.selected;
        return new Map(all).set(id, {status: 'ready', words, selected: words.has(chapter) ? chapter : 0});
      });
    } catch {
      this.chapterData.update(all => new Map(all).set(id, {...all.get(id)!, status: 'error'}));
    }
  }

  scope(bookId: string, chapter = 0): VocabularyBook | undefined {
    const book = this.books().find(item => item.id === bookId);
    if (!book || !chapter) return book;
    const words = this.chapters().get(bookId)?.words.get(chapter);
    return words && {id: bookId, name: book.name + ' · capítulo ' + chapter, words};
  }

  words(bookId: string, order: BookWordOrder, chapter = 0): Word[] {
    const book = this.scope(bookId, chapter);
    return book ? orderBookWords(book, order).map(w => this.content.catalog.wordById.get(w.id)!).filter(Boolean) : [];
  }
}
