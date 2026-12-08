import {ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute} from '@angular/router';
import {ContentService} from '../../content/content.service';

@Component({
  selector:'koine-about', templateUrl:'./about.component.html', styleUrl:'./about.component.css',
  changeDetection:ChangeDetectionStrategy.OnPush
})
export class AboutComponent {
  readonly fragment=toSignal(inject(ActivatedRoute).fragment);
  private readonly references=viewChild.required<ElementRef<HTMLDetailsElement>>('references');
  openReferences(){this.references().nativeElement.open=true;}
  readonly content=inject(ContentService);
  readonly status=signal<'idle'|'loading'|'ready'|'error'>('idle');
  private readonly numberFormat=new Intl.NumberFormat('pt-BR');
  format(value:number){return this.numberFormat.format(value);}
  async loadCounts(){
    if(this.status()==='loading'||this.status()==='ready') return;
    this.status.set('loading');
    try {
      if(!this.content.vocabulary.entries.length) await this.content.refreshVocabulary();
      this.status.set('ready');
    } catch { this.status.set('error'); }
  }
  methodology(){
    const meta=this.content.vocabulary.meta;
    const summary = Array.isArray(meta.methodology) ? meta.methodology.join(' ') : meta.methodology;
    return meta.bibliographicAudit?.publicNote || summary || 'O critério de frequência é independente da organização editorial do livro.';
  }
}

