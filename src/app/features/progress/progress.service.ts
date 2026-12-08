import {Injectable,computed,inject,signal} from '@angular/core';
import {coverage,isMastered,isDue,localDate,validProgress} from '../../../../core.js';
import {Area,Progress,ManualWordState,blankProgress} from '../../content/models';
import {ContentService} from '../../content/content.service';
import {studyStorageKey} from '../../shared/study-storage-key';

const backupFormat = 'bearkhe-progress-v1';

@Injectable({providedIn:'root'})
export class ProgressService {
  private readonly content=inject(ContentService);
  readonly storageKey=studyStorageKey(this.content.hebrew ? "bearkhe-hebrew-study-v1" : "koine-study-v1");
  readonly state=signal<Progress>(blankProgress());
  readonly storageAvailable=signal(true);
  readonly message=signal('');
  private toastTimer?:ReturnType<typeof setTimeout>;
  constructor(){
    try {const stored=JSON.parse(localStorage.getItem(this.storageKey)||'null');if(validProgress(stored))this.state.set(this.restore(stored));
      else if(!stored && this.content.hebrew){
        const key=studyStorageKey('bearkhe-hebrew-strong-v1');
        const next=blankProgress();
        const marks=JSON.parse(localStorage.getItem(key)||'{}');
        for(const [id,state] of Object.entries(marks))if(/^H\d+$/.test(id)&&['learned','unlearned','review'].includes(String(state)))
          next.vocab[id]={attempts:0,correct:0,dates:[],box:0,nextReview:localDate(),mastered:false,manualState:state as ManualWordState};
        const history=JSON.parse(localStorage.getItem(key+':history')||'{}');
        for(const [id,item] of Object.entries(history))if(/^H\d+$/.test(id)&&item&&typeof item==='object'){
          const review={...item,nextReview:(item as {nextReview?:string}).nextReview||localDate()};
          if(validProgress({...next,vocab:{[id]:review}}))Object.assign(next.vocab,{[id]:review});
        }
        this.state.set(next);
      }}
    catch {this.storageAvailable.set(false);}
  }
  private restore(value:Progress):Progress {
    const defaults=blankProgress();
    return {...defaults,...value,levels:{...defaults.levels,...value.levels}};
  }
  mutate(update:(state:Progress)=>void){
    const next=structuredClone(this.state());update(next);this.state.set(next);this.save();
  }
  private save(){
    try{localStorage.setItem(this.storageKey,JSON.stringify(this.state()));}
    catch{if(this.storageAvailable())this.toast('O navegador não permitiu salvar. Exporte seu progresso para preservá-lo.');this.storageAvailable.set(false);}
  }
  level(area:Area){return this.state().levels[area];}
  setLevel(area:Area,level:number){if(Number.isInteger(level)&&level>=0&&level<=3)this.mutate(state=>state.levels[area]=level);}
  toggleLesson(id:string){this.mutate(state=>state.lessons[id]=!state.lessons[id]);this.toast(this.state().lessons[id]?'Aula concluída. Pratique para aplicar o conceito.':'A aula voltou a ficar em aberto.');}
  toggleArticle(id:string){this.mutate(state=>state.articles[id]=!state.articles[id]);}
  completed(area:Area){const state=this.state();return this.content.lessonsFor(area).filter(lesson=>state.lessons[lesson.id]).length;}
  wordState(id:string):ManualWordState|null{return this.state().vocab[id]?.manualState??null;}
  wordLearned(id:string){return isMastered(this.state().vocab[id]);}
  wordStudyState(id:string):ManualWordState {
    return this.wordState(id) ?? (this.wordLearned(id) ? 'learned' : this.state().vocab[id]?.attempts ? 'review' : 'unlearned');
  }
  setWordState(id:string,value:ManualWordState|null){
    if(!this.content.vocabulary.entries.some(word=>word.id===id)||![null,'unlearned','review','learned'].includes(value)||this.wordState(id)===value)return;
    this.mutate(state=>{
      const entry=state.vocab[id]??={attempts:0,correct:0,dates:[],box:0,nextReview:localDate(),mastered:false};
      if(value===null)delete entry.manualState;else entry.manualState=value;
    });
    this.toast(value==='unlearned'?'Palavra marcada como não estudada.':value==='review'?'Palavra marcada para revisar.':value==='learned'?'Palavra marcada como já aprendida.':'Marcação removida. O acompanhamento automático foi retomado.');
  }
  masteredCount(){const state=this.state();return this.content.vocabulary.entries.filter(word=>isMastered(state.vocab[word.id])).length;}
  coreMastered(){const state=this.state();return this.content.vocabulary.entries.filter(word=>word.core300&&isMastered(state.vocab[word.id])).length;}
  coverage(){return coverage(this.content.vocabulary.entries,this.state().vocab,this.content.tokenCount());}
  dueCount(){const state=this.state();return this.content.vocabulary.entries.filter(word=>isDue(state.vocab[word.id])).length;}
  toast(message:string){clearTimeout(this.toastTimer);this.message.set(message);this.toastTimer=setTimeout(()=>this.message.set(''),5500);}
  exportProgress(){
    const backup = {format: backupFormat, language: this.content.lang, progress: this.state()};
    const filename = this.content.hebrew ? 'bereshit' : 'koine';
    const blob = new Blob([JSON.stringify(backup, null, 2)], {type:'application/json'});
    const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`${filename}-progresso-${localDate()}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async importProgress(file:File){
    try{
      if(file.size>4_000_000)throw Error('Arquivo muito grande.');
      const value:unknown=JSON.parse(await file.text());
      const tagged = value !== null && typeof value === 'object' && 'format' in value;
      if (tagged && (value.format !== backupFormat || !('progress' in value) || !('language' in value))) {
        throw Error('O formato deste backup de progresso não é compatível.');
      }
      const saved = tagged && 'progress' in value ? value.progress : value;
      if (!validProgress(saved)) throw Error('Este arquivo não contém um histórico de estudo válido.');

      // Old Koiné backups have no language field. The Hebrew pilot also exported this shape.
      const legacyWords = [...Object.keys(saved.vocab), ...(saved.recentWords ?? [])];
      const legacyLanguage = legacyWords.some(id => /^H\d+$/.test(id) || id.startsWith('M-')) ? 'he' : 'grc';
      const language = tagged && 'language' in value ? value.language : legacyLanguage;
      if (language !== 'grc' && language !== 'he') throw Error('O idioma deste backup não é reconhecido.');
      if (language !== this.content.lang) throw Error('Este backup pertence a outra formação. Abra a formação correspondente para importar.');

      if(!confirm('Importar este arquivo substituirá o progresso salvo neste navegador. Continuar?'))return;
      this.state.set(this.restore(saved));this.save();this.toast('Seu histórico foi importado.');
    }catch(error){this.toast(error instanceof Error?error.message:'Não foi possível importar o arquivo.');}
  }
}
