import {Book} from './hebrew-data';

export interface CorpusBook extends Book {
  counts: [string,number][];
  verses: [number,number,string[],number][];
}

export function wordClass(pos: string) {
  if (pos?.includes('n-pr')) return 'Nome próprio';
  const prefix = pos?.split(/[- ]/)[0];
  return ({n:'Substantivo',v:'Verbo',a:'Adjetivo',adv:'Advérbio',prep:'Preposição',
    conj:'Conjunção',prt:'Partícula',inj:'Interjeição',p:'Pronome'} as Record<string,string>)[prefix] || 'Outras classes';
}

