export const wordPartRoles = {base:'Base lexical',prefix:'Prefixo',suffix:'Sufixo',fused:'Fundido com a preposição'};

const genders: Record<string,string> = {m:'masculino',f:'feminino',b:'de dois gêneros',c:'comum'};
const numbers: Record<string,string> = {s:'singular',p:'plural',d:'dual'};
const states: Record<string,string> = {a:'absoluto',c:'construto',d:'determinado'};
const pronouns: Record<string,string> = {d:'demonstrativo',f:'indefinido',i:'interrogativo',p:'pessoal',r:'relativo'};
const verbs: Record<string,string> = {
  a:'infinitivo absoluto',c:'infinitivo construto',h:'coortativo',i:'imperfeito',
  j:'jussivo',p:'perfeito',q:'perfeito sequencial',r:'particípio ativo',
  s:'particípio passivo',v:'imperativo',w:'imperfeito sequencial'
};
const hebrewStems: Record<string,string> = {
  q:'qal',N:'nifal',p:'piel',P:'pual',h:'hifil',H:'hofal',t:'hitpael',
  o:'polel',O:'polal',r:'hitpolel',m:'poel',M:'poal',k:'palel',K:'pulal',
  Q:'qal passivo',l:'pilpel',L:'polpal',f:'hitpalpel',D:'nitpael',j:'pealal',
  i:'pilel',u:'hotpaal',c:'tifil',v:'hishtafel',w:'nitpalel',y:'nitpoel',z:'hitpoel'
};
const aramaicStems: Record<string,string> = {
  q:'peal',Q:'peil',u:'hitpeel',N:'nifal',p:'pael',P:'itpaal',M:'hitpaal',
  a:'afel',b:'hefal',H:'hofal',h:'haphel',s:'safel',e:'shafel',
  i:'hitpeel',t:'hishtafel',v:'ishtafel',w:'hitafel',o:'polel',z:'itpoel',
  r:'hitpolel',f:'hitpalpel',c:'hefal',m:'mem',l:'palpel',L:'itpalpel',
  O:'itpolel',G:'ittafal'
};
const particles: Record<string,string> = {
  a:'afirmativa',d:'artigo definido',e:'exortativa',i:'interrogativa',j:'interjeição',
  m:'demonstrativa',n:'negativa',o:'marcador de objeto direto',p:'artigo com preposição',r:'relativa'
};

function features(gender:string, number:string, state:string) {
  return [genders[gender],numbers[number],states[state]];
}
function person(n:string) {
  return /^[123]$/.test(n) ? n+'ª pessoa' : '';
}

export function morphologyLabel(code:string):string {
  const [language,category,type,a='',b='',c='',d=''] = code;
  let labels: Array<string|undefined>;
  switch(category) {
    case 'N': labels = [type==='p'?'Nome próprio':type==='g'?'Substantivo gentílico':'Substantivo',...features(a,b,c)];break;
    case 'A': labels = [({c:'Numeral cardinal',o:'Numeral ordinal',g:'Adjetivo gentílico'} as Record<string,string>)[type] || 'Adjetivo',...features(a,b,c)];break;
    case 'P': labels = ['Pronome',pronouns[type],person(a),...features(b,c,'')];break;
    case 'V': labels = ['Verbo',(language==='A'?aramaicStems:hebrewStems)[type],verbs[a],
      ...((a==='r'||a==='s') ? features(b,c,d) : [person(b),...features(c,d,'')])];break;
    case 'S': labels = [({p:'Sufixo pronominal',d:'Sufixo direcional',h:'He paragógico',n:'Nun paragógico'} as Record<string,string>)[type]||'Sufixo',
      person(a),...features(b,c,'')];break;
    case 'R': labels = [type==='d'?'Preposição com artigo definido':'Preposição'];break;
    case 'C': labels = ['Conjunção'];break;
    case 'D': labels = ['Advérbio'];break;
    case 'T': labels = [type==='d'||type==='o'||type==='j' ? particles[type] : 'Partícula '+(particles[type]||'')];break;
    default: return code;
  }
  return labels.filter(Boolean).join(' · ');
}
