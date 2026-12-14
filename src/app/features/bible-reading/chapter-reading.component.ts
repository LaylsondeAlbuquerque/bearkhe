import {afterRenderEffect,ChangeDetectionStrategy,Component,computed,ElementRef,inject,input,resource} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute,Router,Scroll} from '@angular/router';
import {filter} from 'rxjs';
import {ContentService} from '../../content/content.service';
import {Book,readData,Verse} from '../../languages/hebrew/hebrew-data';
import {HebrewReadingComponent} from './hebrew-reading.component';
import {LexicalVerseComponent} from './lexical-verse.component';
import {NtReadingService,ReadingBook,ReadingIndex} from './nt-reading.service';

interface ChapterBook extends Book {
  greek?: ReadingBook;
}

@Component({
  selector: 'bearkhe-chapter',
  imports: [HebrewReadingComponent,LexicalVerseComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (hebrewIndex.error()) {
      <p role="alert">Falha ao abrir o índice.</p>
      <button (click)="hebrewIndex.reload()">Tentar novamente</button>
    } @else if (activeBook(); as book) {
      <div class="tools">
        <label>Livro
          <select #b [value]="book.id" (change)="open(b.value)">
            @for (item of books(); track item.id) {
              <option [value]="item.id" [selected]="book.id===item.id">{{item.name}}</option>
            }
          </select>
        </label>
        <label>Capítulo
          <select #c [value]="chapter()" (change)="open(book.id,c.value)">
            @for (n of book.chapters; track n) {
              <option [value]="n" [selected]="chapter()===n">{{n}}</option>
            }
          </select>
        </label>
      </div>
      @if (book.id!==params().get('book') || (params().has('chapter') && chapter()!==params().get('chapter'))) {
        <p role="status">Referência não encontrada. Mostrando {{book.name}} {{chapter()}}.</p>
      }
      <p class="hint">Selecione uma palavra para consultar o vocabulário e a análise morfológica. O sublinhado pontilhado indica palavras marcadas como aprendidas.</p>
      @if (bookData.error()) {
        <p role="alert">Falha ao abrir este livro.</p>
        <button (click)="bookData.reload()">Tentar novamente</button>
      } @else if (bookData.hasValue()) {
        <section class="passage" [style.--nt-font]="font()+'px'">
          <h2 aria-live="polite">{{book.name}} {{chapter()}}</h2>
          @if (bookData.value().hebrew; as hebrew) {
            <bearkhe-hebrew-passage [verses]="hebrew[chapter()] || []" [font]="font()" [citedVerse]="citedVerse()"/>
          } @else {
            @for (verse of greekVerses(); track verse) {
              <bearkhe-lexical-verse [verse]="verse" [inChapter]="true" [class.cited]="verse.verse===+citedVerse()"/>
            }
          }
          <nav class="pages" aria-label="Navegação entre capítulos">
            <button class="button" [disabled]="chapterIndex()<=0" (click)="open(book.id,book.chapters[chapterIndex()-1])">Capítulo anterior</button>
            <button class="button" [disabled]="chapterIndex()+1>=book.chapters.length" (click)="open(book.id,book.chapters[chapterIndex()+1])">Próximo capítulo</button>
          </nav>
        </section>
      } @else {
        <p role="status">Abrindo o livro…</p>
      }
    } @else {
      <p role="status">Abrindo o índice…</p>
    }
  `,
  styles: `
    bearkhe-lexical-verse {display:block;}
    bearkhe-lexical-verse.cited {border-inline-start:3px solid currentColor;padding-inline-start:.65rem;}
    .tools, .pages {display:flex;flex-wrap:wrap;gap:1rem;align-items:end;margin-block:1.5rem;}
    .tools label {display:grid;gap:.4rem;max-width:100%;}
    .tools select {background:var(--paper);color:var(--ink);border:1px solid var(--line);padding:.6rem;max-width:100%;min-height:44px;font:inherit;}
    .hint {color:var(--muted);}
    .passage {max-width:48rem;margin-inline:auto;}
  `
})
export class ChapterReadingComponent {
  private readonly data = inject(ContentService);
  private readonly source = inject(NtReadingService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly params = toSignal(this.route.queryParamMap, {initialValue:this.route.snapshot.queryParamMap});
  readonly font = input(28);
  readonly greekIndex = input<ReadingIndex|null>(null);
  readonly hebrewIndex = resource({
    params: () => this.data.hebrew ? true : undefined,
    loader: ({abortSignal}) => readData<Book[]>('reading/books.json',abortSignal)
  });
  readonly books = computed<ChapterBook[]>(() => {
    if (this.data.hebrew) return this.hebrewIndex.hasValue() ? this.hebrewIndex.value() : [];
    return (this.greekIndex()?.books ?? []).map(book => ({
      id: book.id, name: book.name, greek: book,
      chapters: [...new Set(book.verses.map(v => String(v.chapter)))]
    }));
  });
  readonly activeBook = computed(() => this.books().find(b => b.id===this.params().get('book')) ?? this.books()[0]);
  readonly chapter = computed(() => {
    const list = this.activeBook()?.chapters ?? [];
    const requested = this.params().get('chapter') ?? '';
    return list.includes(requested) ? requested : list[0];
  });
  readonly chapterIndex = computed(() => this.activeBook()?.chapters.indexOf(this.chapter()) ?? -1);
  readonly citedVerse = computed(() => this.activeBook()?.id===this.params().get('book') && this.chapter()===this.params().get('chapter')
    ? this.params().get('verse') ?? '' : '');
  readonly bookData = resource({
    params: () => this.activeBook(),
    loader: async ({params,abortSignal}) => {
      if (params.greek) return {greek: await this.source.book(params.greek)};
      return {hebrew: await readData<Record<string,Verse[]>>('reading/books/'+params.id+'.json',abortSignal)};
    }
  });
  readonly greekVerses = computed(() => this.bookData.hasValue()
    ? this.bookData.value().greek?.filter(v => v.chapter===Number(this.chapter())) ?? [] : []);

  constructor() {
    const host = inject(ElementRef<HTMLElement>);
    const routerScroll = toSignal(this.router.events.pipe(filter(event => event instanceof Scroll)));
    afterRenderEffect(() => {
      if (this.citedVerse() && this.bookData.hasValue()) {
        // O roteador pode restaurar o topo depois de renderizar um livro já em cache.
        routerScroll();
        host.nativeElement.querySelector('.cited')?.scrollIntoView?.({block:'center'});
      }
    });
  }

  open(book:string,chapter='1') {
    void this.router.navigate([], {relativeTo:this.route,queryParams:{book,chapter}});
  }
}
