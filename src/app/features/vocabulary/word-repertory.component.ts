import {WordLearningToggleComponent} from './word-learning-toggle.component';
import {ChangeDetectionStrategy, Component, Injectable, computed, effect, inject, input, signal} from '@angular/core';
import {ContentService} from '../../content/content.service';
import {ProgressService} from '../progress/progress.service';
import {ActivatedRoute} from '@angular/router';
import {Area, Word} from '../../content/models';
import {IconComponent} from '../../shared/icon.component';
import {StudySessionService} from '../study/study-session.service';
import {BookVocabularyService,BookWordOrder} from './book-vocabulary.service';
import {WordDetailsComponent} from './word-details.component';
import {studyStorageKey} from '../../shared/study-storage-key';

// Keep the repertoire's position while a card or a different tab is opened.
@Injectable({providedIn: 'root'})
export class RepertoryViewState {
  readonly query = signal('');
  readonly filter = signal('all');
  readonly wordClass = signal('all');
  readonly page = signal(0);
  readonly bookId = signal('');
  readonly bookOrder = signal<BookWordOrder>('frequency');
  private readonly hebrew=inject(ContentService).hebrew;
  private readonly storageKey = studyStorageKey(this.hebrew ? "hebrew-repertory-book-v1" : "koine-repertory-book-v1");
  constructor(){
    try{
      const saved=JSON.parse(localStorage.getItem(this.storageKey)||'null');
      if(typeof saved?.bookId==='string' && (this.hebrew?/^(?:[1-2]?[A-Za-z]{2,6})?$/:/^(?:[A-Z0-9]{3})?$/).test(saved.bookId))this.bookId.set(saved.bookId);
      if(['frequency','appearance'].includes(saved?.bookOrder))this.bookOrder.set(saved.bookOrder);
    }catch{/* Keep studying when browser storage is unavailable. */}
  }
  saveBookSelection():void{
    try{localStorage.setItem(this.storageKey,JSON.stringify({bookId:this.bookId(),bookOrder:this.bookOrder()}));}
    catch{/* Browser storage must not block filtering. */}
  }
}

@Component({
  selector: 'koine-word-repertory',
  standalone: true,
  imports: [WordLearningToggleComponent, IconComponent, WordDetailsComponent],
  templateUrl: './word-repertory.component.html',
  styles: ':host {display: contents}',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WordRepertoryComponent {
  readonly detailWord = signal<Word|null>(null);
  readonly content = inject(ContentService);
  readonly progress = inject(ProgressService);
  readonly study = inject(StudySessionService);
  readonly bookVocabulary = inject(BookVocabularyService);
  readonly area = input<Area>('vocabulary');
  private readonly view = inject(RepertoryViewState);
  readonly query = this.view.query;
  readonly filter = this.view.filter;
  readonly wordClass = this.view.wordClass;
  readonly page = this.view.page;
  readonly bookId = this.view.bookId;
  readonly bookOrder = this.view.bookOrder;
  readonly bookChoices = computed(() => this.content.hebrew ? this.bookVocabulary.options() : this.bookVocabulary.books());
  readonly bookStats = computed(() => new Map(this.bookVocabulary.books().map(book=>{
    const learned=book.words.filter(word=>this.progress.wordLearned(word.id)).length;
    return [book.id,{...book,total:book.words.length,learned,remaining:book.words.length-learned}] as const;
  })));
  readonly selectedBook = computed(()=>this.bookStats().get(this.bookId()));
  readonly bookOccurrences = computed(()=>new Map(this.selectedBook()?.words.map(word=>[word.id,word.frequency])||[]));
  readonly filters = [
    ['all', 'Todos os vocábulos'], ['marked', 'Marcadas para revisar'],
    ['mastered', 'Já aprendidas'], ['unlearned', 'Ainda não aprendidas'],
    ...(this.content.hebrew ? [] : [['core', 'Núcleo dos 300']] as const), ['due', 'Revisões de hoje'], ['new', 'Ainda não estudadas']
  ] as const;
  readonly days = [0, 1, 2];
  readonly filtered = computed<Word[]>(() => {
    const matches=this.content.catalog.filterWords({query:this.query(),pos:this.wordClass(),filter:this.filter(),reviews:this.progress.state().vocab});
    if(!this.bookId())return matches;
    const ids=new Set(matches.map(word=>word.id));
    return this.bookVocabulary.words(this.bookId(),this.bookOrder()).filter(word=>ids.has(word.id));
  });
  readonly pages = computed(() => Math.ceil(this.filtered().length / 48));
  readonly currentPage = computed(() => Math.min(this.page(), Math.max(0, this.pages() - 1)));
  readonly visibleWords = computed(() => this.filtered().slice(this.currentPage() * 48, (this.currentPage() + 1) * 48));
  private readonly numberFormat = new Intl.NumberFormat('pt-BR');
  private readonly percentFormat = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 1});

  constructor(){
    effect(() => {
      if (!this.content.hebrew || this.bookId()) void this.bookVocabulary.load();
    });
    const id=inject(ActivatedRoute,{optional:true})?.snapshot.queryParamMap.get('id');
    if(id && this.content.hebrew)this.detailWord.set(this.content.catalog.wordById.get(id) || null);
  }

  format(value: number): string { return this.numberFormat.format(value); }
  percent(value: number): string { return this.percentFormat.format(value); }
  rank(word: Word): string { return String(word.rank).padStart(3, '0'); }
  successfulDays(word: Word): number { return Math.min(this.progress.state().vocab[word.id]?.dates?.length || 0, 3); }

  markWord(word: Word, state: 'unlearned' | 'review' | 'learned'): void {
    this.progress.setWordState(word.id, state);
  }

  changeQuery(event: Event): void { this.query.set((event.target as HTMLInputElement).value); this.page.set(0); }
  changeFilter(event: Event): void { this.filter.set((event.target as HTMLSelectElement).value); this.page.set(0); }
  changeClass(event: Event): void { this.wordClass.set((event.target as HTMLSelectElement).value); this.page.set(0); }
  changeBook(event:Event):void{this.bookId.set((event.target as HTMLSelectElement).value);this.page.set(0);this.view.saveBookSelection();}
  changeBookOrder(event:Event):void{this.bookOrder.set((event.target as HTMLSelectElement).value as BookWordOrder);this.page.set(0);this.view.saveBookSelection();}
  changePage(value: number): void {
    this.page.set(Math.max(0, Math.min(value, this.pages() - 1)));
    document.querySelector('.vocab-toolbar')?.scrollIntoView({block: 'start'});
  }
  studyCore(): void { this.study.start({area: 'vocabulary', mode: 'flashcards', filter: 'core', limit: 10}); }
  studyWord(word: Word): void { this.detailWord.set(null); this.study.start({area: 'vocabulary', mode: 'flashcards', wordId: word.id}); }
}
