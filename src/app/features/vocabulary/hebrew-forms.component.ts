import {Component,computed,input,resource,signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {readData} from '../../languages/hebrew/hebrew-data';
import {morphologyLabel} from '../../languages/hebrew/morphology';
const usage: Record<string,string> = {
  H1: 'Em Gênesis 22.7, Isaque chama Abraão de pai. Em textos genealógicos, a relação pode abranger gerações anteriores.',
  H1004: 'Em Gênesis 19.2, entrar na casa envolve um edifício. Em 2 Samuel 7.16, a associação com o trono aponta para a dinastia de Davi.',
  H1697: 'Em Gênesis 15.1, a palavra do Senhor introduz uma mensagem. Na expressão que abre Gênesis 22.1, o plural retoma acontecimentos anteriores.',
  H776: 'Em Gênesis 1.1, terra aparece ao lado de céus. Em Gênesis 12.1, a ordem de sair da terra indica o território de origem.'
};

type Form=[string,string,number,string];
@Component({selector:'bearkhe-hebrew-forms',imports:[RouterLink],styleUrl:'../formation/hebrew.css',template:`
@if(notes[id()]){<p>{{notes[id()]}}</p>}
<h3>Formas no WLC</h3>
@if(chunk.error()){<button (click)="chunk.reload()">Tentar carregar as formas novamente</button>}
@else if(chunk.hasValue()){
@if(forms().length){<p class="hint">Grafia com os elementos ligados à palavra, análise morfológica da OSHB e uma ocorrência.</p>
@for(f of forms().slice(0,limit());track $index){<p><bdi class="hebrew-word">{{f[0]}}</bdi> · {{describe(f[1])}} · {{f[2]}} ocorr. ·
<a class="entry-link" routerLink="/hebraico/reading" [queryParams]="{book:f[3].split('.')[0],chapter:f[3].split('.')[1],verse:f[3].split('.')[2]}">{{f[3]}}</a></p>}
@if(limit()<forms().length){<button class="text-link" (click)="limit.set(limit()+15)">Mostrar mais formas</button>}
}@else{<p>Sem ocorrência indexada nesta edição.</p>}
}@else{<p>Carregando formas…</p>}
`})
export class HebrewFormsComponent {
 readonly notes=usage;
 describe(code:string) {
   const language=code[0];
   return code.slice(1).split('/').map(part=>morphologyLabel(language+part)).join(' + ');
 }
 readonly id=input.required<string>(); readonly limit=signal(10);
 readonly chunk=resource({params:()=>this.id().startsWith('M-')?'morphemes':String(Number(this.id().slice(1))%64),loader:({params,abortSignal})=>readData<Record<string,Form[]>>('vocabulary/forms/'+params+'.json',abortSignal)});
 readonly forms=computed(()=>this.chunk.hasValue()?this.chunk.value()[this.id()]||[]:[]);
}
