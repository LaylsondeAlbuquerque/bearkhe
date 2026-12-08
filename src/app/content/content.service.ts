import {greek} from '../languages/greek/greek';
import {Injectable,signal} from '@angular/core';
import {createCatalog,Catalog} from '../../../catalog.js';
import {Area,Lesson,Article,Word} from './models';

export class VocabularyMismatchError extends Error {
  constructor(){super('O índice e o repertório pertencem a versões diferentes.');this.name='VocabularyMismatchError';}
}

interface Vocabulary {
  meta: {
    frequency?: {tokens?: number};
    core300?: {coveragePercent?: number};
    bibliographicAudit?: {publicNote?: string};
    methodology?: string | string[];
  };
  entries: Word[];
}

@Injectable({providedIn:'root'})
export class ContentService {
  readonly hebrew:boolean=false;
  get formationName(){return this.hebrew?'Bereshit':'Enarkhe';}
  get root(){return this.hebrew?"/hebraico":"/grego";}
  get lang(){return this.hebrew?"he":"grc";}
  readonly ready=signal(false);
  readonly error=signal('');
  readonly vocabularyOverview=signal<readonly string[] | null>(null);
  lessons:Lesson[]=[];
  articles:Article[]=[];
  vocabulary: Vocabulary = {meta: {}, entries: []};
  catalog:Catalog=createCatalog([],[],[]);
  private loading?:Promise<void>;
  private vocabularyRefresh?:Promise<void>;
  load():Promise<void> {
    if (this.ready()) return Promise.resolve();
    return this.loading ??= this.loadContent();
  }
  private async loadContent(): Promise<void> {
    this.error.set('');
    try {
      await this.fetchContent();
      this.ready.set(true);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Não foi possível carregar o conteúdo.');
    } finally {
      this.loading = undefined;
    }
  }
  loadVocabularyOverview(): Promise<void> { return this.load(); }
  protected async fetchContent(): Promise<void> {
    const [lessons, articles, words] = await Promise.all([
      Promise.all(greek.lessons.map(path => this.readJson<Lesson[]>(path))),
      Promise.all(greek.articles.map(path => this.readJson<Article[]>(path))),
      this.readJson<Vocabulary>(greek.vocabulary)
    ]);
    this.lessons = lessons.flat();
    this.articles = articles.flat();
    this.vocabulary = words;
    this.catalog = createCatalog(this.lessons, this.articles, this.vocabulary.entries);
  }
  private async readJson<T>(path:string):Promise<T> {
    const response = await fetch(new URL(path,document.baseURI),{cache:'no-cache'});
    if (!response.ok) throw Error('Não foi possível carregar ' + path + '.');
    return response.json();
  }
  refreshVocabulary():Promise<void>{
    return this.vocabularyRefresh??=this.fetchVocabulary().finally(()=>{this.vocabularyRefresh=undefined;});
  }
  private async fetchVocabulary(){
    const response=await fetch(new URL(greek.vocabulary,document.baseURI),{cache:'no-cache'});
    if(!response.ok)throw Error('Não foi possível atualizar o repertório.');
    const words=await response.json();
    if(!Array.isArray(words?.entries)||!words.entries.length||words.entries.some((w:Word)=>!w||typeof w.id!=='string'||typeof w.lemma!=='string'||typeof w.meaning!=='string')||new Set(words.entries.map((w:Word)=>w.id)).size!==words.entries.length)throw Error('Repertório inválido.');
    const catalog=createCatalog(this.lessons,this.articles,words.entries);
    this.vocabulary=words;this.catalog=catalog;
  }
  lessonsFor(area:Area,level:number|null=null){return this.catalog.lessonsFor(area,level);}
  articlesFor(area:Area,level:number|null=null){return this.catalog.articlesFor(area,level);}
  tokenCount(){return this.vocabulary.meta.frequency?.tokens||0;}
}
