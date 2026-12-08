import {afterNextRender,afterRenderEffect,ChangeDetectionStrategy,Component,DestroyRef,ElementRef,inject,input,output,Renderer2} from '@angular/core';

@Component({
  selector:'bearkhe-word-popup',
  changeDetection:ChangeDetectionStrategy.OnPush,
  template:'<ng-content/>',
  host:{
    role:'region',
    'aria-label':'Consulta da palavra',
    tabindex:'-1',
    '(document:keydown.escape)':'closeFromKeyboard($event)',
    '(window:resize)':'position()',
    '(window:scroll)':'position()'
  },
  styles:`
    :host {
      position:fixed;
      z-index:20;
      width:min(27rem,calc(100vw - 24px));
      overflow:auto;
      overscroll-behavior:contain;
      box-sizing:border-box;
      padding:1rem;
      color:var(--ink);
      background:var(--paper);
      border:1px solid var(--line);
      border-radius:.5rem;
      box-shadow:0 8px 28px rgb(0 0 0 / 24%);
    }
  `
})
export class WordPopupComponent {
  readonly anchor=input.required<HTMLButtonElement>();
  readonly dismissed=output<void>();
  private readonly host=inject(ElementRef<HTMLElement>).nativeElement;

  constructor(){
    afterRenderEffect(()=>this.position());
    afterNextRender(()=>this.host.focus({preventScroll:true}));
    // Close before the next word's click handler opens its own popup.
    const unlisten=inject(Renderer2).listen('document','click',(event:MouseEvent)=>{
      const target=event.target;
      if(target instanceof Node && !this.host.contains(target) && !this.anchor().contains(target)){
        this.dismissed.emit();
      }
    },{capture:true});
    inject(DestroyRef).onDestroy(unlisten);
  }

  closeFromKeyboard(event: Event){
    const target = event.target;
    if (target instanceof Node && (this.host.contains(target) || this.anchor() === target)) {
      this.close();
    }
  }

  close(){
    this.anchor().focus({preventScroll:true});
    this.dismissed.emit();
  }

  position(){
    const rect=this.anchor().getBoundingClientRect();
    if(rect.bottom<0 || rect.top>window.innerHeight){this.dismissed.emit();return;}
    const margin=12;
    const gap=8;
    const below=window.innerHeight-rect.bottom-gap-margin;
    const above=rect.top-gap-margin;
    const placeBelow=below>=240 || below>=above;
    const width=this.host.offsetWidth;
    const left=Math.max(margin,Math.min(rect.left+rect.width/2-width/2,document.documentElement.clientWidth-width-margin));
    Object.assign(this.host.style,{
      left:left+'px',
      top:placeBelow?rect.bottom+gap+'px':'auto',
      bottom:placeBelow?'auto':window.innerHeight-rect.top+gap+'px',
      maxHeight:Math.max(0,placeBelow?below:above)+'px'
    });
  }
}
