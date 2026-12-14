import {ChangeDetectionStrategy, Component, inject, input, linkedSignal} from '@angular/core';
import {ContentService} from '../../content/content.service';
import {ContentStatusComponent} from '../../shared/content-status.component';
import {ProgressService} from '../progress/progress.service';
import {RouterLink} from '@angular/router';
import {HebrewLexicalSourcesComponent} from '../vocabulary/hebrew-lexical-sources.component';
import {morphologyLabel,wordPartRoles} from '../../languages/hebrew/morphology';
import {WordPopupComponent} from './word-popup.component';
import {Token, Verse} from '../../languages/hebrew/hebrew-data';

@Component({
  selector:'bearkhe-hebrew-passage', changeDetection:ChangeDetectionStrategy.OnPush, imports: [RouterLink,HebrewLexicalSourcesComponent,WordPopupComponent,ContentStatusComponent], styleUrl: '../formation/hebrew.css',
  template: `
        @for(v of verses(); track v){
          <div class="verse" [class.cited]="v.number===citedVerse()" [style.font-size.px]="font()" dir="rtl" lang="he"><sup>{{v.number}}</sup>@for(t of v.tokens; track $index){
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
  `
})
export class HebrewReadingComponent {
  readonly data = inject(ContentService);
  readonly progress=inject(ProgressService);
  readonly font=input(28);
  readonly citedVerse=input('');
  readonly verses=input.required<Verse[]>();
  readonly selection=linkedSignal<Verse[],{verse:string;token:Token;anchor:HTMLButtonElement}|null>({
    source:this.verses, computation:()=>null
  });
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
