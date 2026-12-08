import {ChangeDetectionStrategy,Component,inject} from '@angular/core';
import {ContentService} from '../content/content.service';

@Component({
  selector:'koine-content-status',
  changeDetection:ChangeDetectionStrategy.OnPush,
  template:`@if(content.error()){
    <div role="alert"><p>{{content.error()}}</p>
      <button class="button button-outline button-small" type="button" (click)="retry()">Tentar novamente</button>
    </div>
  }@else{<p role="status">Carregando vocabulário…</p>}`
})
export class ContentStatusComponent {
  protected readonly content=inject(ContentService);

  protected retry(): void {
    void this.content.load();
  }
}
