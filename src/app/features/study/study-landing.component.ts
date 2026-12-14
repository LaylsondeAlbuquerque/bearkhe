import {bookFilter, BookFilterComponent} from '../vocabulary/book-filter.component';
import {ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked} from '@angular/core';
import {ContentService} from '../../content/content.service';
import {ProgressService} from '../progress/progress.service';
import {Area, LEVELS} from '../../content/models';
import {IconComponent} from '../../shared/icon.component';
import {StudyMode, StudySessionService} from './study-session.service';
import {BookVocabularyService,BookWordOrder} from '../vocabulary/book-vocabulary.service';
import {StudySettingsService} from './study-settings.service';

@Component({
  selector: 'koine-study-landing',
  imports: [BookFilterComponent, IconComponent],
  templateUrl: './study-landing.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {style: 'display: contents'}
})
export class StudyLandingComponent {
  readonly area = input.required<Area>();
  readonly mode = input.required<StudyMode>();
  readonly content = inject(ContentService);
  readonly progress = inject(ProgressService);
  private readonly study = inject(StudySessionService);
  private readonly settings = inject(StudySettingsService);
  readonly bookVocabulary = inject(BookVocabularyService);
  readonly levels = LEVELS;
  readonly frequencyGroups = [10, 50, 100, 200, 300];
  readonly size = signal(10);
  readonly sessionSizes = computed(() => this.flash() ? [5, 10, 20, 30, 40, 0] : [5, 10, 20]);
  readonly filter = signal('all');
  readonly topAmount = signal(300);
  readonly bookId = signal('MAT');
  readonly bookOrder = signal<BookWordOrder>('frequency');
  readonly selection = bookFilter(computed(() => this.vocabulary() && this.filter() === 'book' ? this.bookId() : ''));
  readonly selectedBook = this.selection.selected;
  readonly wordState = signal('all');
  readonly lessonId = signal('');
  readonly flash = computed(() => this.mode() === 'flashcards');
  readonly vocabulary = computed(() => this.area() === 'vocabulary');
  readonly lessons = computed(() => this.vocabulary() ? [] : this.content.lessonsFor(this.area(), this.progress.level(this.area())));
  readonly count = computed(() => this.lessons().reduce((sum, lesson) => sum + lesson.questions.filter(question => !this.flash() || ['choice', 'parse'].includes(question.kind)).length, 0));
  readonly title = computed(() => this.flash() ? 'Flashcards' : this.vocabulary() ? 'Prática de vocabulário' : this.area() === 'morphology' ? 'Prática de morfologia' : this.area() === 'semantics' ? 'Prática de semântica' : 'Prática de sintaxe');
  readonly description = computed(() => this.flash()
    ? 'Um conceito por cartão. Selecione a resposta para revelar o verso com a explicação; depois avance no seu ritmo.'
    : this.vocabulary() ? 'Associe palavras a seus sentidos e reconheça o vocábulo a partir do português. Cada desafio recebe uma explicação.'
    : this.area() === 'morphology' ? 'Identifique as características gramaticais das palavras, como caso, gênero e número. Selecione as respostas para fazer a análise morfológica.'
    : this.area() === 'semantics' ? 'Compare hipóteses com os dados da passagem, relacione conceitos e avalie argumentos exegéticos. Cada resposta mostra qual evidência sustenta a análise.'
    : 'Identifique funções, relacione conceitos e organize traduções didáticas. O contexto e a explicação acompanham cada resposta.');
  readonly tips = computed(() => [
    {title: this.flash() ? 'Pense antes de selecionar' : 'Observe antes de responder', text: this.flash() ? 'Tente recordar o sentido ou a análise antes de olhar as alternativas.' : this.area() === 'semantics' ? 'Distinga o que o texto informa, o que a construção favorece e o que seria apenas uma suposição.' : 'Leia o trecho inteiro. A mesma forma pode ter possibilidades diferentes.'},
    {title: 'Use a explicação', text: 'Um erro é uma pista: volte ao padrão ou conceito que ainda precisa de atenção.'},
    {title: this.vocabulary() ? 'Acompanhe sua aprendizagem' : 'Conecte teoria e prática', text: this.vocabulary() ? 'Acertos em três dias diferentes registram a aprendizagem automaticamente. Você também pode marcar a palavra como já aprendida ou para revisar.' : 'Reveja a aula quando precisar. O percurso permanece aberto para você retornar.'}
  ]);
  constructor(){
    effect(() => {
      if (this.vocabulary() && (!this.content.hebrew || this.filter()==='book')) void this.bookVocabulary.load();
    });
    effect(() => {
      const area = this.area(), mode = this.mode();
      untracked(() => {
        const saved = this.settings.load(area, mode);
        this.size.set(saved.size); this.filter.set(saved.filter); this.topAmount.set(saved.topAmount);
        this.bookId.set(saved.bookId); this.bookOrder.set(saved.bookOrder);
        this.wordState.set(saved.wordState); this.lessonId.set(saved.lessonId);
      });
    });
    effect(() => this.settings.save(this.area(), this.mode(), {
      size: this.size(), filter: this.filter(), topAmount: this.topAmount(), bookId: this.bookId(),
      bookOrder: this.bookOrder(), wordState: this.wordState(), lessonId: this.lessonId()
    }));
  }
  value(event: Event): string { return (event.target as HTMLSelectElement).value; }
  selectOrder(event: Event) { this.bookOrder.set(this.value(event) as BookWordOrder); }
  selectBook(event:Event):void{
    const id=this.value(event);
    if(id)this.bookId.set(id);
    this.filter.set(id?'book':'all');
  }
  start(): void {
    // An input may remain mounted while the selected level changes. Ignore a
    // previous level's lesson instead of leaking that filter into this session.
    const selected = this.lessons().some(lesson => lesson.id === this.lessonId()) ? this.lessonId() : undefined;
    const byBook = this.vocabulary() && this.filter() === 'book';
    this.study.start({
      area: this.area(), mode: this.mode(), limit: this.size(),
      filter: this.filter() === 'frequent' ? 'top-' + this.topAmount() : byBook ? 'all' : this.filter(),
      ...(this.vocabulary() ? {wordState: this.wordState()} : {}),
      ...(byBook ? {bookId: this.bookId(), bookOrder: this.bookOrder(), chapter: this.selection.chapter()} : {}),
      lessonId: this.vocabulary() ? undefined : selected
    });
  }
}
