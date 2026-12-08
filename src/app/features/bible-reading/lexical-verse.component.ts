import {ChangeDetectionStrategy,Component,computed,inject,input,signal} from '@angular/core';
import {ContentService} from '../../content/content.service';
import {WordPopupComponent} from './word-popup.component';
import {morphologyLabel as greekMorphology} from '../vocabulary/word-forms.service';
import {morphologyLabel as hebrewMorphology,wordPartRoles} from '../../languages/hebrew/morphology';
import {VerseText} from './nt-reading.service';

interface FormAnalysis {id:string; morphology:string}
interface DisplayToken {text:string; parts:FormAnalysis[]}

@Component({
  selector:'bearkhe-lexical-verse',
  imports:[WordPopupComponent],
  changeDetection:ChangeDetectionStrategy.OnPush,
  template:`
    <p class="verse" [attr.lang]="content.lang" [attr.dir]="direction">@for(token of tokens();track $index){
      @if(token.parts.length){
        <button #anchor type="button" [attr.aria-expanded]="selected()?.token===token" (click)="select(token,anchor)">{{token.text}}</button>
      }@else{<span>{{token.text}}</span>}
    }</p>
    @if(selected(); as selection){
      <bearkhe-word-popup [anchor]="selection.anchor" (dismissed)="selected.set(null)">
        <div class="forms" aria-live="polite">
          <p>Análise morfológica</p>
          <ul>
            @for(form of forms();track $index){
              <li>
                <strong [attr.lang]="content.lang" [attr.dir]="direction">{{form.lemma}}</strong>
                <span>{{form.morphology || 'Análise indisponível para esta ocorrência.'}}</span>
              </li>
            }
          </ul>
        </div>
      </bearkhe-word-popup>
    }
  `,
  styles:`
    .verse {font-family:serif;font-size:var(--nt-font,28px);line-height:1.85;margin:16px 0 0;overflow-wrap:anywhere;white-space:pre-wrap;}
    .verse[lang=grc], .forms strong[lang=grc] {font-family:var(--greek);}
    .verse button {font:inherit;color:inherit;background:transparent;border:0;padding:0;cursor:pointer;}
    .verse button:hover,.verse button[aria-expanded=true] {text-decoration:underline;text-underline-offset:.2em;}
    .forms p {font-weight:600;margin:0 0 .5rem;}
    .forms ul {list-style:none;margin:0;padding:0;}
    .forms li {display:flex;align-items:baseline;gap:.25rem .75rem;flex-wrap:wrap;padding:.25rem 0;}
    .forms strong {font-size:1.25rem;}
  `
})
export class LexicalVerseComponent {
  readonly content=inject(ContentService);
  readonly direction=this.content.hebrew?'rtl':null;
  readonly verse=input.required<VerseText>();
  readonly selected=signal<{token:DisplayToken;anchor:HTMLButtonElement}|null>(null);
  readonly tokens=computed<DisplayToken[]>(()=>{
    const verse=this.verse();
    if(verse.surfaceTokens){
      const tokens=verse.surfaceTokens;
      return tokens.flatMap((token,index)=>{
        const previous=tokens[index-1], next=tokens[index+1];
        const result:DisplayToken[]=[];
        if(token.kind==='qere' && previous?.kind!=='qere')result.push({text:'[',parts:[]});
        const parts=token.parts?.map(([,code,id,role])=>({
          id,morphology:wordPartRoles[role]+' · '+hebrewMorphology(code)
        })) ?? [];
        result.push({text:token.text,parts});
        if(token.kind==='qere' && next?.kind!=='qere')result.push({text:']',parts:[]});
        if(next && token.text!=='־' && !['־','׃'].includes(next.text))result.push({text:' ',parts:[]});
        return result;
      });
    }
    let position=0;
    return (verse.text.match(/\s+|\S+/gu) ?? []).map(text=>{
      if(/^\s/u.test(text))return {text,parts:[]};
      const id=verse.lemmaIds?.[position];
      const analysisId=verse.morphologyIds?.[position++];
      const features=analysisId!=null?verse.morphology?.[analysisId]:undefined;
      return {text,parts:id?[{id,morphology:features?greekMorphology(features):''}]:[]};
    });
  });
  readonly forms=computed(()=>this.selected()?.token.parts.flatMap(part=>{
    const word=this.content.catalog.wordById.get(part.id);
    return word?[{lemma:word.lemma,morphology:part.morphology}]:[];
  }) ?? []);

  select(token:DisplayToken,anchor:HTMLButtonElement){
    this.selected.update(previous=>previous?.token===token?null:{token,anchor});
  }
}
