import {afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild} from '@angular/core';

@Component({
  selector:'bearkhe-nav-strip',
  changeDetection:ChangeDetectionStrategy.OnPush,
  template:`
    <div class="viewport" #viewport (scroll)="measure()"><ng-content/></div>
    @if(before()){<button class="before" aria-label="Ver itens anteriores do menu" (click)="slide(-1)">‹</button>}
    @if(after()){<button class="after" aria-label="Ver mais itens do menu" (click)="slide(1)">›</button>}
  `,
  styles:`
    :host{position:relative;display:block;min-width:0;max-width:100%}
    .viewport{overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding-block:4px;scroll-padding-inline:32px}
    .viewport::-webkit-scrollbar{display:none}
    button{position:absolute;inset-block:0;width:32px;border:0;color:inherit;cursor:pointer;font:1.3rem/1 var(--sans)}
    .before{left:0;background:linear-gradient(to right,var(--nav-surface,var(--paper)) 60%,transparent)}
    .after{right:0;background:linear-gradient(to left,var(--nav-surface,var(--paper)) 60%,transparent)}
  `
})
export class NavStripComponent {
  private readonly viewport=viewChild.required<ElementRef<HTMLElement>>('viewport');
  readonly before=signal(false);
  readonly after=signal(false);
  constructor(){
    const destroy=inject(DestroyRef);
    afterNextRender(()=>{
      if(typeof ResizeObserver==='undefined')return;
      const view=this.viewport().nativeElement;
      const observer=new ResizeObserver(()=>this.measure());
      observer.observe(view);
      if(view.firstElementChild)observer.observe(view.firstElementChild);
      destroy.onDestroy(()=>observer.disconnect());
      this.measure();
    });
  }
  measure(){
    const view=this.viewport().nativeElement;
    this.before.set(view.scrollLeft>1);
    this.after.set(view.clientWidth>0 && view.scrollLeft+view.clientWidth<view.scrollWidth-1);
  }
  slide(direction:number){
    const view=this.viewport().nativeElement;
    view.scrollBy({left:direction*view.clientWidth*.7,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
}
