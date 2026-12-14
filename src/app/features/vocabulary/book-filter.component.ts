import {ChangeDetectionStrategy, Component, computed, effect, inject, input, output, Signal, untracked} from '@angular/core';
import {ContentService} from '../../content/content.service';
import {ProgressService} from '../progress/progress.service';
import {BookVocabularyService, BookWordOrder, VocabularyBook} from './book-vocabulary.service';

function progressFor(book: VocabularyBook, progress: ProgressService) {
  const total = book.words.length;
  const learned = book.words.filter(word => progress.wordLearned(word.id)).length;
  return {...book, total, learned, remaining: total - learned};
}

// The repertoire, flashcards and practice share the chapter of each book.
// Each screen keeps its own book, word order and learning filters.
export function bookFilter(bookId: Signal<string>) {
  const books = inject(BookVocabularyService);
  const progress = inject(ProgressService);
  const book = computed(() => {
    const id = bookId();
    return id ? books.books().find(item => item.id === id) : undefined;
  });
  const state = computed(() => books.chapters().get(bookId()));
  const chapter = computed(() => state()?.selected ?? 0);
  const selected = computed(() => {
    const scope = books.scope(bookId(), chapter());
    return scope && progressFor(scope, progress);
  });

  effect(() => {
    const current = book();
    if (current) untracked(() => void books.loadChapters(current));
  });

  return {bookId, state, chapter, selected};
}

@Component({
  selector: 'koine-book-filter',
  templateUrl: './book-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: ':host { display: contents; }'
})
export class BookFilterComponent {
  readonly prefix = input.required<'session' | 'vocab'>();
  readonly selection = input.required<ReturnType<typeof bookFilter>>();
  readonly order = input.required<BookWordOrder>();
  readonly bookChange = output<Event>();
  readonly orderChange = output<Event>();
  readonly chapterChange = output<void>();

  protected readonly content = inject(ContentService);
  protected readonly books = inject(BookVocabularyService);
  private readonly progress = inject(ProgressService);
  protected readonly choices = computed(() => this.content.hebrew ? this.books.options() : this.books.books());
  protected readonly stats = computed(() => new Map(this.books.books().map(book =>
    [book.id, progressFor(book, this.progress)] as const)));
  protected readonly numbers = computed(() => Array.from(this.selection().state()?.words.keys() ?? []));

  protected selectChapter(value: string) {
    this.books.selectChapter(this.selection().bookId(), Number(value));
    this.chapterChange.emit();
  }

  protected retry() {
    const book = this.books.books().find(item => item.id === this.selection().bookId());
    if (book) void this.books.loadChapters(book);
  }
}
