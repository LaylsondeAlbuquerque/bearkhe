import {Component, computed, inject, input, resource, signal} from '@angular/core';
import {ContentService} from '../../content/content.service';
import {ContentStatusComponent} from '../../shared/content-status.component';
import {ProgressService} from '../progress/progress.service';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {HebrewLexicalSourcesComponent} from '../vocabulary/hebrew-lexical-sources.component';
import {morphologyLabel,wordPartRoles} from '../../languages/hebrew/morphology';
import {WordPopupComponent} from './word-popup.component';
import {Book, readData, Token, Verse} from '../../languages/hebrew/hebrew-data';

@Component({
  selector:'bearkhe-chapter', imports: [RouterLink,HebrewLexicalSourcesComponent,WordPopupComponent,ContentStatusComponent], styleUrl: '../formation/hebrew.css',
  template: `
    @if(index.error()){<p role="alert">Falha ao abrir o índice.</p><button (click)="index.reload()">Tentar novamente</button>}
    @else if(index.hasValue()){
      <div class="tools">
        <label>Livro<select #b [value]="book()" (change)="chooseBook(b.value)">
        @for(item of index.value(); track item.id){<option [value]="item.id" [selected]="book()===item.id">{{item.name}}</option>}</select></label>
        <label>Capítulo<select #c [value]="chapter()" (change)="chooseChapter(c.value)">
        @for(n of chapters(); track n){<option [value]="n" [selected]="chapter()===n">{{n}}</option>}</select></label>
      </div>
      <p class="hint">Selecione uma palavra para consultar o vocabulário. O sublinhado pontilhado indica palavras marcadas como aprendidas.</p>
      @if(bookData.error()){<p role="alert">Falha ao abrir este livro.</p><button (click)="bookData.reload()">Tentar novamente</button>}
      @else if(bookData.hasValue()){
        <section class="passage"><h2>{{activeBook()?.name}} {{chapter()}}</h2>
        @for(v of verses(); track v.number){
          <div class="verse" [class.cited]="v.number===citedVerse() && book()===requestedId && chapter()===requestedChapter" [style.font-size.px]="font()" dir="rtl" lang="he"><sup>{{v.number}}</sup>@for(t of v.tokens; track $index){
            @if(t.codes){@if(t.kind==='qere'){<small lang="pt"> [qerê </small>}
              <button #anchor type="button" [attr.aria-expanded]="selection()?.token===t" [class.learned]="learned(t)" (click)="select(v,t,anchor)">{{t.text}}</button>@if(t.kind==='qere'){<small>]</small>}
            }@else{<span>{{t.text}}</span>}@if(space(v.tokens,$index)){<span>&ngsp;</span>}
          }</div>
          @if(selection(); as sel){@if(sel.verse===v.number){
            <bearkhe-word-popup #popup [anchor]="sel.anchor" (dismissed)="selection.set(null)"><aside class="lookup" aria-live="polite"><button type="button" (click)="popup.close()">Fechar consulta</button>
            <h3><bdi class="hebrew-word" dir="rtl">{{sel.token.text}}</bdi></h3>
            <ul class="morphology-parts">
              @for(part of sel.token.parts; track $index){
                @let word = data.ready() ? data.catalog.wordById.get(part[2]) : undefined;
                <li>
                  <div class="part-heading">
                    @if(part[0]){<bdi class="hebrew-word" lang="he">{{part[0]}}</bdi>}
                    <span>{{roles[part[3]]}} · {{part[3]==='base'||part[3]==='suffix'?label(part[1]):word?.pos ?? label(part[1])}}</span>
                  </div>
                  @if(word){
                    <p><a class="entry-link" [routerLink]="[data.root,'vocabulary','words']" [queryParams]="{id:word.id}"><bdi lang="he">{{word.lemma}}</bdi> @if(part[3]==='base'){ · {{word.id}}}</a> · {{word.meaning}}</p>
                    @if(part[3]==='base'){<bearkhe-lexical-sources [id]="word.id" [augmentedStrong]="part[4]"/>}
                  }
                </li>
              }
            </ul>
            @if(data.ready()){<small>As glosas descrevem possibilidades de sentido. A tradução depende da passagem.</small>}
            @else{<koine-content-status/>}
            </aside></bearkhe-word-popup>
          }}
        }
        <div class="pages"><button class="button" [disabled]="chapterIndex()<=0" (click)="chooseChapter(chapters()[chapterIndex()-1])">Capítulo anterior</button>
        <button class="button" [disabled]="chapterIndex()+1>=chapters().length" (click)="chooseChapter(chapters()[chapterIndex()+1])">Próximo capítulo</button></div>
        </section>
      }@else{<p role="status">Abrindo o livro…</p>}
    }@else{<p role="status">Abrindo o índice…</p>}
  `
})
export class HebrewReadingComponent {
  readonly data = inject(ContentService);
  readonly progress=inject(ProgressService);
  private readonly params=inject(ActivatedRoute).snapshot.queryParamMap;
  private readonly requestedBook=this.params.get('book') || '';
  readonly requestedId=this.requestedBook;
  readonly requestedChapter=this.params.get('chapter');
  readonly citedVerse=signal(this.params.get('verse'));
  readonly font=input(28);
  readonly index = resource({loader: ({abortSignal}) => readData<Book[]>('reading/books.json', abortSignal)});
  readonly book = signal(this.requestedBook || 'Gen');
  readonly chapter = signal(/^\d+$/.test(this.params.get('chapter')||'')?this.params.get('chapter')!:'1');
  readonly selection = signal<{verse:string;token:Token;anchor:HTMLButtonElement}|null>(null);
  readonly bookData = resource({params:()=>this.activeBook()?.id, loader:({params,abortSignal}) =>
    readData<Record<string, Verse[]>>('reading/books/'+params+'.json',abortSignal)});
  readonly activeBook = computed(()=>this.index.hasValue() ? this.index.value().find(b=>b.id===this.book()):undefined);
  readonly chapters = computed(()=>this.activeBook()?.chapters || []);
  readonly chapterIndex = computed(()=>this.chapters().indexOf(this.chapter()));
  readonly verses = computed(()=>this.bookData.hasValue()?this.bookData.value()[this.chapter()] || []:[]);
  chooseBook(id:string) { this.book.set(id); this.chooseChapter(this.chapters()[0] || '1'); }
  chooseChapter(num:string) { this.chapter.set(num); this.selection.set(null); }
  select(v:Verse,t:Token,anchor:HTMLButtonElement) {
    this.selection.update(previous=>previous?.token===t?null:{verse:v.number,token:t,anchor});
    if(this.selection()) void this.data.load();
  }
  readonly label = morphologyLabel;
  readonly roles = wordPartRoles;
  learned(token:Token) {
    const parts=token.parts;
    return !!parts?.length && parts.every(part=>this.progress.wordLearned(part[2]));
  }
  space(tokens:Token[], i:number) {
    return tokens[i].kind!=='x-maqqef' && !['x-maqqef','x-sof-pasuq'].includes(tokens[i+1]?.kind);
  }
}
