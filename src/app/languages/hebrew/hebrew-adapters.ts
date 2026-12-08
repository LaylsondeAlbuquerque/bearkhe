import {inject, Injectable, signal} from '@angular/core';
import {createCatalog} from '../../../../catalog.js';
import {ContentService} from '../../content/content.service';
import {Word} from '../../content/models';
import {BookVocabularyService} from '../../features/vocabulary/book-vocabulary.service';
import {NtReadingService, ReadingBook, ReadingIndex, VerseText} from '../../features/bible-reading/nt-reading.service';
import {CorpusBook, wordClass} from './hebrew-corpus';
import {Book, MorphemeEntry, StrongEntry, Verse, readData} from './hebrew-data';

interface HebrewFrequencies {
  entries: Record<string, number>;
  books: Pick<Book, 'id' | 'name'>[];
}

@Injectable()
export class HebrewContent extends ContentService {
  override readonly hebrew = true;
  readonly bookOptions = signal<HebrewFrequencies['books']>([]);
  private frequencies?: Promise<HebrewFrequencies>;
  private corpus?: Promise<CorpusBook[]>;

  override refreshVocabulary() { return this.load(); }

  override async loadVocabularyOverview() {
    await this.loadFrequencies();
  }

  loadCorpus() {
    return this.corpus ??= readData<CorpusBook[]>('vocabulary/corpus.json').catch(error => {
      this.corpus = undefined;
      throw error;
    });
  }

  private loadFrequencies() {
    return this.frequencies ??= readData<HebrewFrequencies>('vocabulary/frequencies.json').then(data => {
      this.vocabularyOverview.set(Object.keys(data.entries));
      this.bookOptions.set(data.books);
      return data;
    }).catch(error => {
      this.frequencies = undefined;
      throw error;
    });
  }

  protected override async fetchContent() {
    const [lexicon, frequencies, morphemes] = await Promise.all([
      readData<{entries:StrongEntry[]}>('vocabulary/strong-pt.json'),
      this.loadFrequencies(),
      readData<MorphemeEntry[]>('vocabulary/morphemes.json')
    ]);
    const count = (id: string) => frequencies.entries[id] ?? 0;
    const words:Word[] = [...lexicon.entries,...morphemes]
      .sort((a,b)=>count(b.id)-count(a.id)||a.id.localeCompare(b.id,'en',{numeric:true}))
      .map((entry,index)=>({
        id:entry.id,lemma:entry.lemma,meaning:entry.pt,
        pos:entry.id.startsWith('M-')?entry.pos:wordClass(entry.pos),
        frequency:count(entry.id),rank:index+1,level:0,core300:false,aliases:[entry.id]
      }));
    const tokens = words.reduce((sum,word)=>sum+word.frequency,0);
    this.vocabulary = {entries:words,meta:{frequency:{tokens}}};
    this.catalog = createCatalog([],[],words);
  }
}
@Injectable()
export class HebrewBooks extends BookVocabularyService {
  private readonly source = inject(HebrewContent);
  override options() {
    return this.source.bookOptions();
  }

  protected override async fetchBooks() {
    const books = await this.source.loadCorpus();
    return books.map(book => ({
      id:book.id,name:book.name,
      words:book.counts.map(([id,frequency],i)=>({id,frequency,first:i+1}))
    }));
  }
}
@Injectable()
export class HebrewReading extends NtReadingService {
  private readonly source = inject(HebrewContent);
  private readonly texts = new Map<string,Promise<VerseText[]>>();
  override async load():Promise<ReadingIndex> {
    const [,books] = await Promise.all([this.source.load(),this.source.loadCorpus()]);
    if(!this.source.ready()) throw Error(this.source.error());
    return {version:1,meta:{edition:'WLC',totals:{}},books:books.map(b=>({id:b.id,name:b.name,verses:b.verses.map(([chapter,verse,ids,tokens])=>({
      chapter,verse,aligned:true,tokens,external:[],requires:ids
    }))}))};
  }
  override book(book:ReadingBook) {
    let result=this.texts.get(book.id);
    if(!result) {
      result=readData<Record<string,Verse[]>>('reading/books/'+book.id+'.json').then(chapters=>Object.entries(chapters).flatMap(([chapter,rows])=>rows.map(v=>({
        chapter:+chapter,verse:+v.number,surfaceTokens:v.tokens,text:v.tokens.map(t=>t.kind==='qere'?'['+t.text+']':t.text).join(' ').replace(/ *־ */g,'־').replace(/ +׃/g,'׃')
      })))).catch(err=>{this.texts.delete(book.id);throw err;});
      this.texts.set(book.id,result);
    }
    return result;
  }
}
