import {NavStripComponent} from '../../shared/nav-strip.component';
import {ChangeDetectionStrategy,Component,HostListener,computed,effect,inject,signal} from '@angular/core';
import {NavigationEnd,NavigationStart,Router,RouterLink,RouterOutlet} from '@angular/router';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {ContentService} from '../../content/content.service';
import {ContentStatusComponent} from '../../shared/content-status.component';
import {ProgressService} from '../progress/progress.service';
import {StudySessionService} from '../study/study-session.service';
import {StudySessionComponent} from '../study/study-session.component';
import {IconComponent} from '../../shared/icon.component';
import {Area,AREA_KEYS,AREAS,LEVELS,Word} from '../../content/models';
import {getTheme,toggleTheme} from '../../../../appearance.js';
import {normalize} from '../../../../core.js';

@Component({selector:'koine-greek-shell',standalone:true,imports:[NavStripComponent,RouterOutlet,RouterLink,IconComponent,StudySessionComponent,ContentStatusComponent],changeDetection:ChangeDetectionStrategy.OnPush,templateUrl:'./greek-shell.component.html',styles:[':host{display:block}']})
export class GreekShellComponent {
 readonly content=inject(ContentService);
 readonly progress=inject(ProgressService);
 readonly study=inject(StudySessionService);
 private readonly router=inject(Router);
 readonly areas=AREAS;readonly areaKeys:Area[]=this.content.hebrew?['vocabulary']:AREA_KEYS;readonly levels=LEVELS;
 readonly active=signal<string>('home');readonly crumb=signal('Meus estudos');
 readonly displayActive=computed(()=>this.study.session()?.area||this.active());
 readonly pageTitle=signal('Seu espaço de estudo');
 readonly menuOpen=signal(false);readonly searchOpen=signal(false);readonly query=signal('');
 readonly theme=signal(getTheme());
 readonly searchTerm=computed(()=>normalize(this.query().trim()));
 readonly readings=computed(()=>this.content.ready()&&this.searchTerm().length>=2?this.content.catalog.searchReadings(this.searchTerm()):[]);
 readonly words=computed(()=>this.content.ready()&&this.searchTerm().length>=2?this.content.catalog.searchWords(this.searchTerm()):[]);
 readonly themeLabel=computed(()=>this.theme()==='dark'?'Ativar modo claro':'Ativar modo noturno');
 constructor(){
  if (!this.content.hebrew) void this.content.load();
  effect(()=>{document.title=`${this.study.session()?'Estudando':this.pageTitle()} · ${this.content.formationName}`;});
  this.router.events.pipe(takeUntilDestroyed()).subscribe(event=>{
   if(event instanceof NavigationStart){this.study.clear();this.menuOpen.set(false);this.searchOpen.set(false);}
   if(event instanceof NavigationEnd){
    const parts=event.urlAfterRedirects.split('?')[0].split('/').filter(Boolean).slice(1),key=parts[0];
    const area=AREA_KEYS.includes(key as Area)?key as Area:null;
    this.active.set(area||(['progress','reading'].includes(key)?key:'home'));
    this.crumb.set(area?`${AREAS[area].name}${parts[1]==='lesson'?' / Aula':parts[1]==='article'?' / Artigo':''}`:key==='reading'?(this.content.hebrew?'Leitura da Bíblia Hebraica':'Leitura do Novo Testamento'):key==='progress'?'Meu progresso':'Meus estudos');
    this.pageTitle.set(area?AREAS[area].name:key==='reading'?(this.content.hebrew?'Leitura da Bíblia Hebraica':'Leitura do Novo Testamento'):key==='progress'?'Meu progresso':'Seu espaço de estudo');
   }
  });
 }
 toggleTheme(){this.theme.set(toggleTheme());}
 toggleMenu(){this.menuOpen.update(value=>!value);}
 closeMenu(){this.menuOpen.set(false);setTimeout(()=>document.querySelector<HTMLButtonElement>('.menu-toggle')?.focus());}
 openSearch(){this.query.set('');this.searchOpen.set(true);if(this.content.hebrew)void this.content.load();setTimeout(()=>document.getElementById('global-search')?.focus());}
 closeSearch(){this.searchOpen.set(false);setTimeout(()=>document.querySelector<HTMLButtonElement>('.search-toggle')?.focus());}
 overlayClick(event:MouseEvent){if(event.target===event.currentTarget)this.closeSearch();}
 searchWord(word:Word){this.searchOpen.set(false);this.study.start({area:'vocabulary',mode:'flashcards',wordId:word.id});}
 skip(event:Event){event.preventDefault();const main=document.getElementById('main');main?.focus({preventScroll:true});main?.scrollIntoView({block:'start'});}
 retryContent(){void this.content.load();}
 @HostListener('document:keydown',['$event'])
 keydown(event:KeyboardEvent){
  const target=document.activeElement as HTMLElement|null;
  if(event.key==='Escape'){if(this.searchOpen())this.closeSearch();else if(this.menuOpen())this.closeMenu();}
  if(event.key==='/'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!target?.isContentEditable&&!['INPUT','TEXTAREA','SELECT'].includes(target?.tagName||'')){event.preventDefault();if(this.content.hebrew||this.content.ready())this.openSearch();}
  if(event.key==='Tab'&&this.searchOpen()){
   const controls=Array.from(document.querySelectorAll<HTMLElement>('.search-dialog button,.search-dialog a,.search-dialog input'));
   const first=controls[0],last=controls.at(-1);
   if(event.shiftKey&&target===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&target===last){event.preventDefault();first?.focus();}
  }
 }
}
