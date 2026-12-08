import {Injectable,Optional,Inject,InjectionToken} from '@angular/core';
import {Area} from '../../content/models';
import {studyStorageKey} from '../../shared/study-storage-key';
import {BookWordOrder} from '../vocabulary/book-vocabulary.service';
import {StudyMode} from './study-session.service';

export interface StudySettings {
  size: number;
  filter: string;
  topAmount: number;
  bookId: string;
  bookOrder: BookWordOrder;
  wordState: string;
  lessonId: string;
}

const HEBREW_SETTINGS = new InjectionToken<boolean>('Hebrew study settings');
const defaults = (): StudySettings => ({size: 10, filter: 'all', topAmount: 300,
  bookId: 'MAT', bookOrder: 'frequency', wordState: 'all', lessonId: ''});

@Injectable({providedIn: 'root'})
export class StudySettingsService {
  constructor(@Optional() @Inject(HEBREW_SETTINGS) hebrew?:boolean){this.hebrew=!!hebrew;}
  private readonly hebrew:boolean;
  private key(area: Area, mode: StudyMode): string {
    return studyStorageKey(this.hebrew ? "hebrew-study-settings-v1" : "koine-study-settings-v1", `:${area}:${mode}`);
  }

  load(area: Area, mode: StudyMode): StudySettings {
    const settings = defaults();
    if(this.hebrew)settings.bookId='Gen';
    try {
      const saved = JSON.parse(localStorage.getItem(this.key(area, mode)) || 'null');
      if (!saved || typeof saved !== 'object') return settings;
      if ((mode === 'flashcards' ? [5, 10, 20, 30, 40, 0] : [5, 10, 20]).includes(saved.size)) settings.size = saved.size;
      if (['all', 'book', 'frequent'].includes(saved.filter)) settings.filter = saved.filter;
      if ([10, 50, 100, 200, 300].includes(saved.topAmount)) settings.topAmount = saved.topAmount;
      if (typeof saved.bookId === 'string' && (this.hebrew?/^[1-2]?[A-Za-z]{2,6}$/:/^[A-Z0-9]{3}$/).test(saved.bookId)) settings.bookId = saved.bookId;
      if (['frequency', 'appearance'].includes(saved.bookOrder)) settings.bookOrder = saved.bookOrder;
      if (['all', 'unlearned', 'mastered', 'marked', 'due', 'new'].includes(saved.wordState)) settings.wordState = saved.wordState;
      if (typeof saved.lessonId === 'string') settings.lessonId = saved.lessonId;
    } catch { /* Storage may be unavailable; studying still works. */ }
    return settings;
  }

  save(area: Area, mode: StudyMode, settings: StudySettings): void {
    try { localStorage.setItem(this.key(area, mode), JSON.stringify(settings)); }
    catch { /* Preferences must never prevent starting a session. */ }
  }
}
