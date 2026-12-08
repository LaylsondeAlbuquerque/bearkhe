import {NavStripComponent} from '../../../shared/nav-strip.component';
import {afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, computed, ElementRef, inject, signal, viewChild} from '@angular/core';
import {RouterLink} from '@angular/router';
import {getTheme, toggleTheme, mountHomeMotion, unmountHomeMotion} from '../../../../../appearance.js';
import {normalize} from '../../../../../core.js';
import {AboutComponent} from '../../about/about.component';
import {IconComponent} from '../../../shared/icon.component';

const destinations = [
  {name:'Bereshit · Hebraico bíblico', path:'/hebraico/home'},
  {name:'Enarkhe · Grego koiné', path:'/grego/home'},
  {name:'Vocabulário hebraico', path:'/hebraico/vocabulary/words'},
  {name:'Vocabulário grego', path:'/grego/vocabulary/words'},
  {name:'Leitura da Bíblia Hebraica', path:'/hebraico/reading'},
  {name:'Leitura do Novo Testamento', path:'/grego/reading'},
  {name:'Morfologia grega', path:'/grego/morphology/path'},
  {name:'Sintaxe grega', path:'/grego/syntax/path'},
  {name:'Semântica grega', path:'/grego/semantics/path'},
  {name:'Sobre o projeto', path:'/', fragment:'sobre'}
];

@Component({
  selector:'bearkhe-language-choice', imports:[NavStripComponent,RouterLink, AboutComponent, IconComponent],
  templateUrl:'./language-choice.component.html', styleUrl:'./language-choice.component.css',
  changeDetection:ChangeDetectionStrategy.OnPush
})
export class LanguageChoiceComponent {
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  readonly aboutVisible = signal(false);
  private readonly about = viewChild.required<ElementRef<HTMLElement>>('aboutSection');
  readonly theme = signal(getTheme());
  readonly menuOpen = signal(false);
  readonly split = signal(50);
  readonly latinProgress = signal(0);
  private targetLatin = 0;
  private entryTimer?: ReturnType<typeof setTimeout>;
  readonly side = signal<'he'|'grc'|null>(null);
  readonly tool = signal<'search'|'progress'>('search');
  readonly query = signal('');
  readonly results = computed(()=>destinations.filter(d=>normalize(d.name).includes(normalize(this.query().trim()))));
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  constructor() {
    const destroyRef=inject(DestroyRef);
    destroyRef.onDestroy(()=>clearTimeout(this.entryTimer));
    afterNextRender(()=>{
      mountHomeMotion('grc',this.panel().nativeElement);
      const section=this.about().nativeElement;
      let frame=0;
      const measure=()=>{
        frame=0;
        const page=document.documentElement;
        const atEnd=window.scrollY+page.clientHeight>=page.scrollHeight-2;
        this.aboutVisible.set(window.scrollY>1 && (atEnd || section.getBoundingClientRect().top<=page.clientHeight*.22));
      };
      const schedule=()=>{if(!frame) frame=requestAnimationFrame(measure);};
      const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(schedule);
      observer?.observe(section);
      window.addEventListener('scroll',schedule,{passive:true});
      window.addEventListener('resize',schedule);
      measure();
      destroyRef.onDestroy(()=>{
        unmountHomeMotion();
        window.removeEventListener('scroll',schedule);
        window.removeEventListener('resize',schedule);
        observer?.disconnect();
        cancelAnimationFrame(frame);
      });
    });
  }

  move(event:PointerEvent) {
    if(event.pointerType==='touch' || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    const rect=(event.currentTarget as HTMLElement).getBoundingClientRect();
    const ratio=Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width));
    const offset=ratio-.5;
    const neutralBand=.04;
    const distance=Math.max(0,Math.abs(offset)-neutralBand)/(.5-neutralBand);
    this.split.set(50-Math.sign(offset)*34*distance);
    if(distance===0){this.reset();return;}
    const side=offset<0?'he':'grc';
    this.targetLatin=Math.min(1,Math.max(0,(distance-.24)/.62));
    if(this.side()!==side){
      clearTimeout(this.entryTimer);
      this.side.set(side);
      this.latinProgress.set(0);
      // Deixe a palavra se formar mesmo se o cursor entrar pela borda externa.
      this.entryTimer=setTimeout(()=>{
        this.entryTimer=undefined;
        this.latinProgress.set(this.targetLatin);
      },260);
    }else if(this.entryTimer===undefined){
      this.latinProgress.set(this.targetLatin);
    }
  }
  highlight(side:'he'|'grc') {
    this.side.set(side);
    this.latinProgress.set(1);
    this.split.set(side==='he'?70:30);
  }
  reset(){
    clearTimeout(this.entryTimer);
    this.entryTimer=undefined;
    this.side.set(null);
    this.latinProgress.set(0);
    this.split.set(50);
  }
  changeTheme(){this.theme.set(toggleTheme());}
  open(tool:'search'|'progress'){
    this.tool.set(tool);
    this.query.set('');
    this.dialog().nativeElement.showModal();
    if(tool==='search') requestAnimationFrame(()=>this.dialog().nativeElement.querySelector('input')?.focus());
  }
  close(){this.dialog().nativeElement.close();}
}

