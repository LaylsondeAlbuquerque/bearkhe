import {inject} from '@angular/core';
import {Router,Routes} from '@angular/router';
import {ContentService} from '../../content/content.service';
import {ProgressService} from '../../features/progress/progress.service';
import {StudySessionService} from '../../features/study/study-session.service';
import {StudySettingsService} from '../../features/study/study-settings.service';
import {RepertoryViewState} from '../../features/vocabulary/word-repertory.component';
import {BookVocabularyService} from '../../features/vocabulary/book-vocabulary.service';
import {NtReadingService} from '../../features/bible-reading/nt-reading.service';
import {HebrewContent,HebrewBooks,HebrewReading} from './hebrew-adapters';

export function hebrewRoutes():Routes {return [{
  path:'',providers:[HebrewContent,{provide:ContentService,useExisting:HebrewContent},
    {provide:BookVocabularyService,useClass:HebrewBooks},{provide:NtReadingService,useClass:HebrewReading},
    ProgressService,StudySessionService,RepertoryViewState,{provide:StudySettingsService,useFactory:()=>new StudySettingsService(true)}],
  loadComponent:()=>import('../../features/formation/greek-shell.component').then(m=>m.GreekShellComponent),
  children:[
    {path:'',pathMatch:'full',redirectTo:'home'},
    {path:'home',loadComponent:()=>import('../../features/home/formation-home/home.component').then(m=>m.HomeComponent)},
    {path:'vocabulary',pathMatch:'full',redirectTo:({queryParams})=> {
      return inject(Router).createUrlTree(['/hebraico/vocabulary/words'],{queryParams});
    }},
    ...['words','practice','flashcards'].map(tab=>({path:'vocabulary/'+tab,data:{area:'vocabulary',tab},
      loadComponent:()=>import('../../features/formation/area.component').then(m=>m.AreaComponent)})),
    {path:'reading',loadComponent:()=>import('../../features/bible-reading/nt-reading.component').then(m=>m.NtReadingComponent)},
    {path:'progress',loadComponent:()=>import('../../features/progress/progress.component').then(m=>m.ProgressComponent)}
  ]
}];}
