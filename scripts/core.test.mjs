import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reviewAnswer,isMastered,isDue,validProgress,vocabularyQuestion,selectWords,meaningsOverlap,coverage,selectStudyQuestions,shufflePairOrder} from '../core.js';
const words=JSON.parse(readFileSync(new URL('../data/greek/vocabulary/entries.json',import.meta.url))).entries;
const blank=()=>({version:1,levels:{morphology:0,syntax:0,vocabulary:0},lessons:{},vocab:{},answers:{},sessions:0});

test('due and never-practiced learning states intersect frequency groups without duplicate scope options',()=>{
 const sample=words.slice(0,12),reviews={
  [sample[0].id]:{attempts:1,nextReview:'2026-03-19'},
  [sample[1].id]:{attempts:1,nextReview:'2026-03-21'},
  [sample[2].id]:{attempts:0,manualState:'review',nextReview:'2027-01-01'},
  [sample[3].id]:{attempts:0,manualState:'learned',nextReview:'2026-01-01'}
 };
 const due=selectWords(sample,reviews,{filter:'top-10',state:'due',day:'2026-03-20',limit:20});
 assert.deepEqual(new Set(due.map(w=>w.id)),new Set([sample[0].id,sample[2].id]));
 const fresh=selectWords(sample,reviews,{filter:'top-10',state:'new',limit:20});
 assert(fresh.every(w=>w.rank<=10&&(!reviews[w.id]||reviews[w.id].attempts===0)));
 assert.equal(fresh.length,8);
});

test('matching order never leaves a correct pair on the same row',()=>{
 let seed=87231;
 const random=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
 for(let count=2;count<=12;count++)for(let sample=0;sample<250;sample++){
  const order=shufflePairOrder(count,random);
  assert.deepEqual([...order].sort((a,b)=>a-b),Array.from({length:count},(_,i)=>i));
  assert.ok(order.every((value,row)=>value!==row),`Fixed pair in ${order}`);
 }
});

test('matching order handles small sets and constant random boundaries without retries',()=>{
 assert.deepEqual(shufflePairOrder(0),[]);
 assert.deepEqual(shufflePairOrder(1),[0]);
 for(const value of [0,1-Number.EPSILON])for(const count of [2,3,4,12]){
  let draws=0;
  const order=shufflePairOrder(count,()=>{draws++;return value;});
  assert.equal(draws,count-1);
  assert.ok(order.every((item,row)=>item!==row));
  assert.equal(new Set(order).size,count);
 }
 assert.deepEqual(shufflePairOrder(2,()=>0),[1,0]);
 assert.throws(()=>shufflePairOrder(-1),RangeError);
 assert.throws(()=>shufflePairOrder(2.5),RangeError);
});

test('matching order remains deterministic, varied and independent between calls',()=>{
 const generator=()=>{let seed=12345;return()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};};
 const firstRandom=generator(),secondRandom=generator(),variations=new Set();
 for(let sample=0;sample<100;sample++){
  const first=shufflePairOrder(4,firstRandom),second=shufflePairOrder(4,secondRandom);
  assert.deepEqual(first,second);variations.add(first.join(','));
 }
 assert.ok(variations.size>=4);
 const changed=shufflePairOrder(3,()=>0);changed[0]=999;
 assert.deepEqual(shufflePairOrder(3,()=>0),[1,2,0]);
});
test('memorization requires three distinct days and mistakes return the word to review',()=>{
 let entry=reviewAnswer(undefined,true,'2026-10-30');
 for(let i=0;i<10;i++)entry=reviewAnswer(entry,true,'2026-10-30');
 assert.equal(entry.dates.length,1);assert.equal(isMastered(entry),false);
 entry=reviewAnswer(entry,true,'2026-10-31');assert.equal(isMastered(entry),false);
 entry=reviewAnswer(entry,true,'2026-11-03');assert.equal(isMastered(entry),true);assert.equal(entry.nextReview,'2026-11-10');
 entry=reviewAnswer(entry,false,'2026-11-10');assert.equal(isMastered(entry),false);assert.deepEqual(entry.dates,[]);assert.equal(entry.nextReview,'2026-11-11');
});
test('manual learned and review states override scheduling without manufacturing successful days',()=>{
 const untouched={attempts:0,correct:0,dates:[],box:0,nextReview:'2099-01-01',mastered:false};
 const learned={...untouched,manualState:'learned'};
 assert.equal(isMastered(learned),true);assert.equal(isDue(learned,'2099-02-01'),false);
 assert.equal(validProgress({...blank(),vocab:{a:learned}}),true);
 let automatic;
 for(const day of ['2026-10-20','2026-10-23','2026-10-30'])automatic=reviewAnswer(automatic,true,day);
 const marked={...automatic,nextReview:'2099-01-01',manualState:'review'};
 assert.equal(isMastered(marked),false);assert.equal(isDue(marked,'2026-11-03'),true);
 assert.equal(marked.mastered,true);assert.deepEqual(marked.dates,automatic.dates);
 assert.equal(validProgress({...blank(),vocab:{a:marked}}),true);
 const sample=[{id:'learned',frequency:20},{id:'marked',frequency:30}];
 assert.equal(coverage(sample,{learned,marked},100),20);
});
test('answers preserve manual review choices and mistakes return manually learned words to review',()=>{
 const learned={attempts:0,correct:0,dates:[],box:0,nextReview:'2099-01-01',mastered:false,manualState:'learned'};
 const correct=reviewAnswer(learned,true,'2026-11-03');
 assert.equal(correct.manualState,'learned');assert.equal(correct.attempts,1);assert.deepEqual(correct.dates,['2026-11-03']);
 assert.equal(isMastered(correct),true);
 const mistake=reviewAnswer(correct,false,'2026-11-04');
 assert.equal(mistake.manualState,'review');assert.equal(isMastered(mistake),false);
 assert.equal(isDue(mistake,'2026-11-04'),true);assert.deepEqual(mistake.dates,[]);
 let marked={...learned,manualState:'review'};
 for(const day of ['2026-11-05','2026-11-06','2026-11-07'])marked=reviewAnswer(marked,true,day);
 assert.equal(marked.mastered,true);assert.equal(marked.manualState,'review');assert.equal(isMastered(marked),false);
 assert.equal(validProgress({...blank(),vocab:{a:marked,b:mistake}}),true);
});
test('backup validation accepts manual-only records but rejects invalid states and invented automatic mastery',()=>{
 const entry={attempts:0,correct:0,dates:[],box:0,nextReview:'2026-11-03',mastered:false};
 for(const manualState of [undefined,'review','learned'])assert.equal(validProgress({...blank(),vocab:{a:{...entry,manualState}}}),true);
 for(const manualState of [null,false,0,'mastered','',{},[]])assert.equal(validProgress({...blank(),vocab:{a:{...entry,manualState}}}),false);
 assert.equal(validProgress({...blank(),vocab:{a:{...entry,manualState:'learned',mastered:true}}}),false);
 assert.equal(validProgress({...blank(),vocab:{a:{...entry,manualState:'learned',dates:['2026-11-01']}}}),false);
});
test('backup validation rejects corrupted history instead of granting false mastery',()=>{
 const value=blank();assert.equal(validProgress(value),true);
 value.vocab.a=reviewAnswer(undefined,true,'2026-10-30');assert.equal(validProgress(value),true);
 value.vocab.a.dates=['2026-10-30','2026-10-30','2026-10-30'];value.vocab.a.mastered=true;assert.equal(validProgress(value),false);assert.equal(isMastered(value.vocab.a),false);
 for(const invalid of [{...blank(),answers:null},{...blank(),sessions:-1},{...blank(),levels:{morphology:9,syntax:0,vocabulary:0}}])assert.equal(validProgress(invalid),false);
});
test('backup validation rejects mastery and review boxes unsupported by actual successes',()=>{
 let review;
 for(const day of ['2026-10-20','2026-10-23','2026-10-30'])review=reviewAnswer(review,true,day);
 assert.equal(validProgress({...blank(),vocab:{a:review}}),true);
 assert.equal(validProgress({...blank(),vocab:{a:{...review,correct:1}}}),false);
 const first=reviewAnswer(undefined,true,'2026-10-30');
 assert.equal(validProgress({...blank(),vocab:{a:{...first,box:5}}}),false);
 assert.equal(validProgress({...blank(),vocab:{a:reviewAnswer(review,false,'2026-10-31')}}),true);
});
test('review selection prioritizes due words, never duplicates and respects core filter',()=>{
 const example=words.slice(0,6),review={[example[1].id]:reviewAnswer(undefined,true,'2026-10-20')};
 const selected=selectWords(example,review,{limit:4,day:'2026-10-30',random:()=>.5});
 assert.equal(selected[0].id,example[1].id);assert.equal(new Set(selected.map(w=>w.id)).size,4);
 assert.equal(selectWords(example,review,{filter:'due',day:'2026-10-30'}).length,1);
 assert.equal(selectWords(words,{}, {filter:'core',limit:2000}).length,300);
});

test('frequency groups include exactly the ranked 10, 50, 100, 200 or 300 words',()=>{
 const before=JSON.stringify(words);
 for(const amount of [10,50,100,200,300]){
  const selected=selectWords(words,{}, {filter:`top-${amount}`,limit:2000,random:()=>.5});
  assert.equal(selected.length,amount);
  assert.deepEqual(new Set(selected.map(word=>word.id)),new Set(words.filter(word=>word.rank<=amount).map(word=>word.id)));
  assert.equal(new Set(selected.map(word=>word.id)).size,amount);
 }
 assert.equal(JSON.stringify(words),before);
});

test('frequency groups retain review and recent-word priorities inside the selected group',()=>{
 const example=Array.from({length:12},(_,index)=>({id:`rank-${index+1}`,rank:index+1,level:index%4,core300:true}));
 const reviews={
  'rank-2':reviewAnswer(undefined,true,'2026-10-20'),
  'rank-11':reviewAnswer(undefined,true,'2026-10-20')
 };
 const selected=selectWords(example,reviews,{filter:'top-10',limit:5,day:'2026-10-30',recent:['rank-1'],random:()=>.5});
 assert.equal(selected[0].id,'rank-2');
 assert.ok(selected.every(word=>word.rank<=10));
 assert.equal(selected.some(word=>word.id==='rank-1'),false);
 assert.equal(new Set(selected.map(word=>word.level)).size>1,true);
 assert.equal(selectWords([...example,{id:'missing-rank',level:0,core300:true}],{}, {filter:'top-10',limit:100}).length,10);
});
test('vocabulary state groups intersect frequency groups and never duplicate manual-only reviews',()=>{
 const pool=Array.from({length:12},(_,index)=>({id:`w${index+1}`,rank:index+1,level:0,core300:index<10}));
 const empty={attempts:0,correct:0,dates:[],box:0,nextReview:'2099-01-01',mastered:false};
 let automatic;
 for(const day of ['2026-10-20','2026-10-23','2026-10-30'])automatic=reviewAnswer(automatic,true,day);
 const reviews={w1:{...empty,manualState:'learned'},w2:{...empty,manualState:'review'},w3:automatic,
  w4:reviewAnswer(undefined,true,'2026-11-03'),w11:{...empty,manualState:'review'},w12:{...empty,manualState:'learned'}};
 const ids=options=>selectWords(pool,reviews,{filter:'top-10',limit:50,day:'2026-11-03',random:()=>.5,...options}).map(word=>word.id);
 assert.deepEqual(new Set(ids({state:'mastered'})),new Set(['w1','w3']));
 assert.deepEqual(ids({state:'marked'}),['w2']);
 assert.deepEqual(new Set(ids({state:'unlearned'})),new Set(['w2','w4','w5','w6','w7','w8','w9','w10']));
 const all=ids({state:'all'});assert.equal(all.length,10);assert.equal(new Set(all).size,10);
 const newIds=ids({filter:'new'});assert(newIds.includes('w1'));assert(newIds.includes('w2'));
 assert(!newIds.includes('w3'));assert(!newIds.includes('w4'));assert.equal(new Set(newIds).size,newIds.length);
 assert.deepEqual(new Set(ids({filter:'marked'})),new Set(['w2','w11']));
 assert.deepEqual(new Set(ids({filter:'mastered'})),new Set(['w1','w3','w12']));
 assert.deepEqual(new Set(ids({filter:'unlearned'})),new Set(['w2','w4','w5','w6','w7','w8','w9','w10','w11']));
});
test('negation gloss qualifiers cannot become a second valid answer',()=>{
 const word={id:'a',lemma:'οὐ',meaning:'não',pos:'advérbio'};
 const other=[{id:'b',meaning:'não (negação não assertiva)'},{id:'c',meaning:'pedra'},{id:'d',meaning:'céu'},{id:'e',meaning:'escrever'}];
 const q=vocabularyQuestion(word,[word,...other]);assert.equal(q.options.length,4);assert.equal(q.options.includes(other[0].meaning),false);
 assert.equal(meaningsOverlap('palavra; discurso','palavra; dito'),true);
});
test('all lexical flashcards have unique alternatives and exclude overlapping glosses',()=>{
 for(const word of words){const q=vocabularyQuestion(word,words,()=>.5);assert.equal(q.options[q.answer],word.meaning);assert.equal(new Set(q.options).size,4);for(const [i,option] of q.options.entries())if(i!==q.answer)assert.equal(meaningsOverlap(word.meaning,option),false,word.lemma);}
});
test('lexical coverage counts occurrences only for mastered words',()=>{
 const example=words.slice(0,2),review={};review[example[0].id]={mastered:true,dates:['2026-10-20','2026-10-23','2026-10-30']};
 assert.equal(coverage(example,review,100000),example[0].frequency/100000*100);
});

test('study sessions prefer unseen questions and do not repeat a recent session',()=>{
 const pool=Array.from({length:30},(_,i)=>({id:`q${i}`,lessonId:`lesson${i%5}`,kind:['choice','parse','match'][i%3]}));
 const first=selectStudyQuestions(pool,{}, {limit:10,random:()=>.5});
 const recent=first.map(q=>q.id),answers=Object.fromEntries(recent.map(id=>[id,{correct:true}]));
 const second=selectStudyQuestions(pool,answers,{limit:10,recent,random:()=>.5});
 assert.equal(second.some(q=>recent.includes(q.id)),false);
 assert.equal(selectStudyQuestions(pool,{}, {limit:10,recent,random:()=>.5}).some(q=>recent.includes(q.id)),false);
 assert.equal(new Set(second.map(q=>q.id)).size,10);
 assert.ok(second.every((q,i)=>!i||q.lessonId!==second[i-1].lessonId));
 const small=selectStudyQuestions([pool[0],pool[0],pool[1]],{}, {limit:10});
 assert.equal(small.length,2);assert.equal(new Set(small.map(q=>q.id)).size,2);
});
test('vocabulary sessions avoid recently presented words when others are available',()=>{
 const pool=words.slice(0,15),first=selectWords(pool,{}, {limit:5,random:()=>.5});
 const second=selectWords(pool,{}, {limit:5,recent:first.map(w=>w.id),random:()=>.5});
 assert.equal(second.some(w=>first.some(other=>other.id===w.id)),false);
 const reviews={[pool[0].id]:reviewAnswer(undefined,true,'2026-10-20')};
 assert.equal(selectWords(pool,reviews,{limit:1,recent:[pool[0].id],day:'2026-10-31'})[0].id,pool[0].id);
});
test('reverse lexical challenges have one Greek answer and distinct alternatives',()=>{
 for(const word of words.filter((_,i)=>i%19===0)){
  const q=vocabularyQuestion(word,words,()=>.5,true);
  assert.equal(q.options[q.answer],word.lemma);assert.equal(q.stimulus,word.meaning);
  assert.equal(new Set(q.options).size,4);assert.equal(q.greek,null);
 }
});
test('lexical sampling skips repeated labels and overlaps without changing the repertoire',()=>{
 const target={id:'target',lemma:'λόγος',meaning:'palavra',pos:'substantivo'};
 const pool=[target,{id:'overlap',lemma:'ῥῆμα',meaning:'palavra; dito'},
  {id:'a',lemma:'λίθος',meaning:'pedra'},{id:'duplicate',lemma:'πέτρα',meaning:'pedra'},
  {id:'b',lemma:'οἶκος',meaning:'casa'},{id:'c',lemma:'θεός',meaning:'Deus'}];
 const before=structuredClone(pool);
 for(const reverse of [false,true]){
  const q=vocabularyQuestion(target,pool,()=>0,reverse);
  assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
  assert.equal(q.options[q.answer],reverse?target.lemma:target.meaning);
  assert.ok(!q.options.includes(reverse?'ῥῆμα':'palavra; dito'));
 }
 assert.deepEqual(pool,before);
 const scarce=vocabularyQuestion(target,pool.slice(0,3),()=>0);
 assert.deepEqual(new Set(scarce.options),new Set(['palavra','pedra']));
});
test('older backups remain valid and recent history is bounded',()=>{
 assert.equal(validProgress(blank()),true);
 assert.equal(validProgress({...blank(),recentQuestions:['q1'],recentWords:['w1']}),true);
 assert.equal(validProgress({...blank(),recentQuestions:Array(201).fill('q1')}),false);
 assert.equal(validProgress({...blank(),recentWords:[null]}),false);
 assert.equal(validProgress({...blank(),articles:{'am-m-alfabeto':true}}),true);
 assert.equal(validProgress({...blank(),articles:{'am-m-alfabeto':'lido'}}),false);
});


test('new semantic levels validate without rejecting older backups',()=>{
 const old=blank();assert.equal(validProgress(old),true);
 for(const semantics of [0,1,2,3])assert.equal(validProgress({...old,levels:{...old.levels,semantics}}),true);
 for(const semantics of [-1,4,'2',null])assert.equal(validProgress({...old,levels:{...old.levels,semantics}}),false);
});


test('not-studied overrides automatic mastery without deleting history and remains a valid backup',()=>{
 let automatic;
 for(const day of ['2026-10-20','2026-10-23','2026-10-30'])automatic=reviewAnswer(automatic,true,day);
 const reset={...automatic,manualState:'unlearned'};
 assert.equal(isMastered(reset),false);
 assert.equal(isDue(reset,'2026-12-01'),false);
 assert.equal(validProgress({...blank(),vocab:{a:reset}}),true);
 const word={id:'a',rank:1,level:0,frequency:20};
 assert.equal(selectWords([word],{a:reset},{filter:'new'}).length,1);
 assert.equal(selectWords([word],{a:reset},{state:'mastered'}).length,0);
 assert.deepEqual(reset.dates,automatic.dates);
 assert.equal(coverage([word],{a:reset},100),0);
 const resumed=reviewAnswer(reset,true,'2026-11-17');
 assert.equal(resumed.manualState,undefined);
 assert.equal(resumed.attempts,automatic.attempts+1);
 assert.equal(reset.manualState,'unlearned');
});
