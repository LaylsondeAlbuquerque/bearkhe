import {inject} from '@angular/core';
import {RedirectFunction, Router, Routes} from '@angular/router';
import {greek} from './languages/greek/greek';

const greekPages: Routes = [
 {path:'',pathMatch:'full',redirectTo:'home'},
 {path:'home',loadComponent:()=>import('./features/home/formation-home/home.component').then(m=>m.HomeComponent)},
 {path:'progress',loadComponent:()=>import('./features/progress/progress.component').then(m=>m.ProgressComponent)},
 {path:'about',loadComponent:()=>import('./features/about/about.component').then(m=>m.AboutComponent)},
 {path:'reading',loadComponent:()=>import('./features/bible-reading/nt-reading.component').then(m=>m.NtReadingComponent)},
 {path:':area/lesson/:id',data:{kind:'lesson'},loadComponent:()=>import('./features/lessons/reading.component').then(m=>m.ReadingComponent)},
 {path:':area/article/:id',data:{kind:'article'},loadComponent:()=>import('./features/lessons/reading.component').then(m=>m.ReadingComponent)},
 {path:':area/:tab',loadComponent:()=>import('./features/formation/area.component').then(m=>m.AreaComponent)},
 {path:':area', pathMatch:'full', redirectTo:':area/path'},
 {path:'**', redirectTo:'home'}
];

// Preserve bookmarks, including query parameters and fragments from the original site.
const legacyGreek: RedirectFunction = ({url, queryParams, fragment}) =>
  inject(Router).createUrlTree(['/', greek.slug, ...url.map(segment => segment.path)], {queryParams, fragment: fragment ?? undefined});

export const routes: Routes = [
  {path: '', pathMatch: 'full', title: 'Bearkhe', loadComponent: () =>
    import('./features/home/language-choice/language-choice.component').then(m => m.LanguageChoiceComponent)},
  {path: greek.slug, loadComponent: () =>
    import('./features/formation/greek-shell.component').then(m => m.GreekShellComponent), children: greekPages},
  {matcher: segments => ['home','about','progress','reading','morphology','syntax','semantics','vocabulary'].includes(segments[0]?.path)
    ? {consumed: segments} : null, redirectTo: legacyGreek},
  {path: '**', redirectTo: ''}
];
