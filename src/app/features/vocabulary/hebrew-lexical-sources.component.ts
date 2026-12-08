import {Component,computed,input,resource,signal} from '@angular/core';
import {readData} from '../../languages/hebrew/hebrew-data';

interface ReadingSense {
  lemma:string;
  transliteration:string;
  bdb:string;
  codes:string[];
  shared:string[];
  additional:string[];
}
interface LexicalComparison {
  definition:string;
  usage:string;
  alternatives:ReadingSense[];
}

@Component({
  selector:'bearkhe-lexical-sources',
  template:`
  <details (toggle)="opened.set($any($event.target).open)">
    <summary>Comparar Strong e BDB</summary>
    @if(index.error()){<p role="alert">Não foi possível carregar as fontes.</p><button class="text-link" (click)="index.reload()">Tentar novamente</button>}
    @else if(entry();as data){
      <p><strong>Strong</strong> <span lang="en">{{data.definition || data.usage}}</span></p>
      @if(data.definition && data.usage){<p><strong>Equivalentes de uso no Strong</strong> <span lang="en">{{data.usage}}</span></p>}
      @if(data.alternatives.length){
        <p>Glosas em inglês. As correspondências com o Strong são comparações de texto. Consulte o contexto para decidir o sentido da ocorrência.</p>
        @for(sense of data.alternatives;track $index){
          <section>
            <strong><bdi lang="he">{{sense.lemma}}</bdi></strong> {{sense.transliteration}}
            @if(matchesOccurrence(sense)){<small> · Código desta ocorrência</small>}
            @if(sense.bdb){<small> · BDB {{sense.bdb}}</small>}
            @if(sense.shared.length){<p><strong>Glosas coincidentes</strong> <span lang="en">{{sense.shared.join('; ')}}</span></p>}
            @if(sense.additional.length){<p><strong>Outras glosas no BDB e no índice lexical</strong> <span lang="en">{{sense.additional.join('; ')}}</span></p>}
            @if(!sense.shared.length&&!sense.additional.length){<p>Vínculo no índice lexical sem glosas cadastradas.</p>}
          </section>
        }
      }@else{<p>O índice do projeto OSHB não associa este número a uma entrada adicional.</p>}
    }@else if(opened()){<p role="status">Carregando fontes lexicais…</p>}
  </details>`
})
export class HebrewLexicalSourcesComponent {
  readonly id=input.required<string>();
  readonly augmentedStrong=input<string>();
  matchesOccurrence(sense:ReadingSense) {
    const code=this.augmentedStrong()?.replace(/\s+/g,'').replace(/\+$/,'');
    return !!code && sense.codes.some(item=>item.replace(/\s+/g,'')===code);
  }
  readonly opened=signal(false);
  readonly index=resource({
    params:()=>this.opened()?Number(this.id().slice(1))%64:undefined,
    loader:({params,abortSignal})=>readData<Record<string,LexicalComparison>>('vocabulary/senses/'+params+'.json',abortSignal)
  });
  readonly entry=computed(()=>this.index.hasValue()?this.index.value()[this.id()]:undefined);
}
