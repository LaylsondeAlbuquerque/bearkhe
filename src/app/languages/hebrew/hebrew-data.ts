export interface StrongEntry {
  id: string; lemma: string; language: string; pos: string; sourceField: string; english: string; pt: string;
}
export interface Book {id: string; name: string; chapters: string[]}
export interface MorphemeEntry {id:string; lemma:string; pos:string; pt:string}
export type WordPart = [surface:string, morphology:string, id:string, role:'base'|'prefix'|'suffix'|'fused', augmentedStrong?:string];
export interface Token {text: string; codes?: string[]; parts?: WordPart[]; kind: string}
export interface Verse {number: string; tokens: Token[]}
export async function readData<T>(file: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(new URL('data/hebrew/' + file, document.baseURI), {signal,cache:'no-cache'});
  if (!response.ok) throw Error('Falha ao carregar ' + file);
  return response.json();
}

