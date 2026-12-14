import {TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {RouterTestingHarness} from '@angular/router/testing';
import {readFileSync} from 'node:fs';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {routes} from './app.routes';
import type {ReadingIndex} from './features/bible-reading/nt-reading.service';
import {ProgressService} from './features/progress/progress.service';
import {ContentService} from './content/content.service';

describe('Entrada do Bearkhe e links gregos', () => {
  const fetchData = vi.fn(async (url: URL) => {
    const path = url.pathname.slice(url.pathname.indexOf('/data/') + 1);
    const data = readFileSync(path, 'utf8');
    return {ok: true, json: async () => JSON.parse(data)};
  });

  beforeEach(() => {
    localStorage.clear();
    fetchData.mockClear();
    vi.stubGlobal('fetch', fetchData);
    TestBed.configureTestingModule({providers: [provideRouter(routes)]});
  });
  afterEach(() => vi.unstubAllGlobals());

  it('oferece dois caminhos e carrega o conteúdo grego somente ao entrar', async () => {
    const harness = await RouterTestingHarness.create('/');
    const page = harness.routeNativeElement!;
    const links = page.querySelectorAll('.pairs a');
    expect(links.length).toBe(2);
    expect(Array.from(links, a => a.getAttribute('href'))).toEqual(['/hebraico/home','/grego/home']);
    expect(fetchData).not.toHaveBeenCalled();
    await harness.navigateByUrl(links[1].getAttribute('href')!);
    await TestBed.inject(ContentService).load();
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('koine-home')).toBeTruthy();
  });

  it.each([['hebraico','Bereshit'],['grego','Enarkhe']])('separa a home de %s do portal Bearkhe',async (language,name)=>{
    const harness=await RouterTestingHarness.create('/'+language);
    const page=harness.routeNativeElement!;
    await vi.waitFor(()=>{harness.detectChanges();expect(page.querySelector('#home-title')).toBeTruthy();});
    expect(TestBed.inject(Router).url).toBe('/'+language+'/home');
    const brand=page.querySelector<HTMLAnchorElement>('.wordmark')!;
    expect(brand.textContent?.trim()).toBe(name+'.');
    expect(brand.getAttribute('href')).toBe('/');
    const home=page.querySelector<HTMLAnchorElement>('.main-nav a')!;
    expect(home.getAttribute('href')).toBe('/'+language+'/home');
    if(language==='hebraico'){
      expect(page.querySelector('#home-title')?.textContent).toContain('Bíblia Hebraica');
      expect(page.querySelector('main a[href*="/grego"]')).toBeNull();
      expect(page.querySelectorAll('.formation-cover svg[data-art="hebrew"]')).toHaveLength(2);
      await vi.waitFor(()=>{
        harness.detectChanges();
        expect(page.querySelector('.hero-bottom')?.textContent).toContain('8.702');
      });
      expect(fetchData.mock.calls.map(([url])=>url.pathname)).toEqual(['/data/hebrew/vocabulary/frequencies.json']);
    }
  });

  it.each(['/about','/grego/about'])('leva o endereço anterior %s à seção do projeto',async path=>{
    const harness=await RouterTestingHarness.create(path);
    expect(TestBed.inject(Router).url).toBe('/#sobre');
    expect(harness.routeNativeElement?.querySelector('#sobre koine-about')).toBeTruthy();
  });

  it('consulta o léxico hebraico uma vez sem baixar o corpus',async ()=>{
    const harness=await RouterTestingHarness.create('/hebraico/home');
    const page=harness.routeNativeElement!;
    page.querySelector<HTMLButtonElement>('.search-toggle')!.click();
    harness.detectChanges();
    const input=page.querySelector<HTMLInputElement>('#global-search')!;
    input.value='H7225';
    input.dispatchEvent(new Event('input'));
    await vi.waitFor(()=>{harness.detectChanges();expect(page.querySelector('.search-result')).toBeTruthy();});
    await harness.navigateByUrl('/hebraico/vocabulary/words');
    await vi.waitFor(()=>{harness.detectChanges();expect(page.querySelector('koine-word-repertory')).toBeTruthy();});
    const paths=fetchData.mock.calls.map(([url])=>url.pathname);
    expect(paths.filter(name=>name.endsWith('/strong-pt.json'))).toHaveLength(1);
    expect(paths.filter(name=>name.endsWith('/frequencies.json'))).toHaveLength(1);
    expect(paths.some(name=>name.endsWith('/corpus.json'))).toBe(false);
  });

  it('abre uma aula por um favorito anterior e preserva parâmetros e fragmento', async () => {
    const harness = await RouterTestingHarness.create('/morphology/lesson/m-alfabeto?modo=ler#inicio');
    await TestBed.inject(ContentService).load();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/grego/morphology/lesson/m-alfabeto?modo=ler#inicio');
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toMatch(/alfabeto/i);
    await harness.navigateByUrl('/vocabulary');
    expect(TestBed.inject(Router).url).toBe('/grego/vocabulary/path');
    await harness.navigateByUrl('/vocabulary/words');
    expect(TestBed.inject(Router).url).toBe('/grego/vocabulary/words');
    expect(harness.routeNativeElement!.querySelector('koine-word-repertory')).toBeTruthy();
  });

  it.each(['flashcards','practice'])('abre a sessão compartilhada de hebraico em %s',async mode=>{
    const harness=await RouterTestingHarness.create('/hebraico/vocabulary/'+mode);
    const page=harness.routeNativeElement!;
    await vi.waitFor(()=>{harness.detectChanges();expect(page.querySelector('#session-book')).toBeTruthy();});
    const book=page.querySelector<HTMLSelectElement>('#session-book')!;
    const corpusRequests=()=>fetchData.mock.calls.filter(([url])=>url.pathname.endsWith('/corpus.json')).length;
    expect(book.querySelector('option[value="Gen"]')).toBeTruthy();
    expect(corpusRequests()).toBe(0);
    book.value='Gen';book.dispatchEvent(new Event('change'));
    await vi.waitFor(()=>{
      harness.detectChanges();
      expect(page.querySelector('#session-book-order')).toBeTruthy();
    });
    expect(corpusRequests()).toBe(1);
    page.querySelector<HTMLButtonElement>('.study-start .button-primary')!.click();
    harness.detectChanges();
    expect(page.querySelector('koine-study-session')).toBeTruthy();
    expect(page.querySelector('koine-study-session')?.textContent).toMatch(/[א-ת]/);
    expect(fetchData.mock.calls.some(([url])=>url.pathname.includes('/data/greek/'))).toBe(false);
  });

  it('consulta o lema de uma forma flexionada no leitor grego', async () => {
    const harness=await RouterTestingHarness.create('/grego/reading');
    await TestBed.inject(ContentService).load();
    const index:ReadingIndex=JSON.parse(readFileSync('data/greek/reading/index.json','utf8'));
    const firstVerse=index.books.find(b=>b.id==='JHN')!.verses[0];
    const progress=TestBed.inject(ProgressService);
    for(const id of firstVerse.requires)progress.setWordState(id,'learned');
    const page=harness.routeNativeElement!;
    await vi.waitFor(()=>{
      harness.detectChanges();
      expect(page.querySelector('select option[value="JHN"]')).toBeTruthy();
    });
    const book=page.querySelector<HTMLSelectElement>('select')!;
    book.value='JHN';
    book.dispatchEvent(new Event('change'));
    const article=()=>Array.from(page.querySelectorAll('.nt-verse')).find(row=>row.querySelector('h2')?.textContent==='João 1:1');
    const button=()=>Array.from(article()?.querySelectorAll('bearkhe-lexical-verse button')??[]).find(word=>word.textContent==='ἦν');
    await vi.waitFor(()=>{harness.detectChanges();expect(button()).toBeTruthy();});
    (button() as HTMLButtonElement).click();
    harness.detectChanges();
    const popup=article()?.querySelector('bearkhe-word-popup');
    expect(popup?.querySelector('strong')?.textContent).toBe('εἰμί');
    expect(popup?.querySelector('li span')?.textContent).toBe('Verbo · indicativo · imperfeito · voz ativa · 3ª pessoa · singular');
    expect(popup?.textContent?.replace(/\s/g,'')).toBe('AnálisemorfológicaεἰμίVerbo·indicativo·imperfeito·vozativa·3ªpessoa·singular');
    page.querySelector('h1')!.click();
    harness.detectChanges();
    expect(page.querySelector('bearkhe-word-popup')).toBeNull();
    const chapter=page.querySelectorAll<HTMLSelectElement>('koine-nt-reading select')[1];
    chapter.value='1';
    chapter.dispatchEvent(new Event('change'));
    harness.detectChanges();
    await vi.waitFor(()=>{harness.detectChanges();expect(button()).toBeTruthy();});
    article()!.querySelector<HTMLButtonElement>('button.text-link')!.click();
    await vi.waitFor(()=>{
      harness.detectChanges();
      expect(page.querySelector('.passage .cited button.learned')).toBeTruthy();
    });
    page.querySelector<HTMLButtonElement>('.nt-modes button')!.click();
    await vi.waitFor(()=>{
      harness.detectChanges();
      expect(Array.from(page.querySelectorAll<HTMLSelectElement>('koine-nt-reading select'),s=>s.value)).toEqual(['JHN','1']);
      expect(button()).toBeTruthy();
    });
  });

  it('lê e navega pelo texto grego completo sem exigir palavras aprendidas', async () => {
    const harness=await RouterTestingHarness.create('/grego/reading');
    await TestBed.inject(ContentService).load();
    const page=harness.routeNativeElement!;
    const button=(label:string)=>Array.from(page.querySelectorAll<HTMLButtonElement>('koine-nt-reading button'))
      .find(item=>item.textContent?.trim()===label)!;
    const select=(index:number,value:string)=>{
      const field=page.querySelectorAll<HTMLSelectElement>('koine-nt-reading select')[index];
      field.value=value;
      field.dispatchEvent(new Event('change'));
    };
    const opened=(title:string)=>vi.waitFor(()=>{
      harness.detectChanges();
      expect(page.querySelector('.passage h2')?.textContent?.trim()).toBe(title);
    });
    await vi.waitFor(()=>{harness.detectChanges();expect(page.querySelector('#reading-results .empty-state')).toBeTruthy();});
    button('Texto completo').click();
    await opened('Mateus 1');
    expect(page.querySelectorAll<HTMLSelectElement>('koine-nt-reading select')[0].options).toHaveLength(27);
    select(0,'JHN');
    await opened('João 1');
    expect(page.querySelectorAll('.passage bearkhe-lexical-verse')).toHaveLength(51);
    expect(button('Capítulo anterior').disabled).toBe(true);
    button('ἦν').click();
    harness.detectChanges();
    expect(page.querySelector('bearkhe-word-popup strong')?.textContent).toBe('εἰμί');
    expect(page.querySelector('bearkhe-word-popup li span')?.textContent).toContain('imperfeito');
    expect(page.querySelector('bearkhe-word-popup .meaning')?.textContent).toContain('ser; estar; existir');
    select(1,'2');
    await opened('João 2');
    expect(page.querySelector('bearkhe-word-popup')).toBeNull();
    button('Próximo capítulo').click();
    await opened('João 3');
    button('Capítulo anterior').click();
    await opened('João 2');
    button('Meu vocabulário').click();
    await vi.waitFor(()=>{harness.detectChanges();expect(page.querySelector('#reading-results .empty-state')).toBeTruthy();});
    expect(page.querySelector('.passage')).toBeNull();
    expect(TestBed.inject(ProgressService).state().vocab).toEqual({});
  });

  it('abre o versículo grego indicado pelo link e baixa apenas o livro solicitado', async () => {
    const harness=await RouterTestingHarness.create('/grego/reading?book=JHN&chapter=1&verse=1');
    const page=harness.routeNativeElement!;
    await vi.waitFor(()=>{
      harness.detectChanges();
      expect(page.querySelector('.passage .cited')?.textContent).toContain('Ἐν ἀρχῇ ἦν ὁ λόγος');
    });
    const books=fetchData.mock.calls.map(([url])=>url.pathname).filter(path=>/\/greek\/reading\/[A-Z0-9]{3}\.json$/.test(path));
    expect(books).toEqual(['/data/greek/reading/JHN.json']);
    const passage=page.querySelector('.passage .cited')!;
    const word=Array.from(passage.querySelectorAll('button')).find(item=>item.textContent==='ἦν')!;
    word.click();
    harness.detectChanges();
    const link=passage.querySelector<HTMLAnchorElement>('bearkhe-word-popup a')!;
    await harness.navigateByUrl(link.getAttribute('href')!);
    await vi.waitFor(()=>{
      harness.detectChanges();
      expect(page.querySelector('#word-detail-title')?.textContent).toBe('εἰμί');
    });
  });

  it('aguarda vocabulário aprendido antes de mostrar a leitura filtrada em hebraico', async () => {
    const harness=await RouterTestingHarness.create('/hebraico/reading');
    const page=harness.routeNativeElement!;
    await vi.waitFor(()=>{
      harness.detectChanges();
      expect(page.querySelector('#reading-results .empty-state')).toBeTruthy();
      expect(page.querySelector('.nt-verse')).toBeNull();
    });
  });

  it('exige nomes próprios e morfemas na leitura hebraica com marcações antigas', async () => {
    const key='bearkhe-hebrew-strong-v1:'+new URL('.',document.baseURI).pathname;
    localStorage.setItem(key,JSON.stringify({H1121:'learned'}));
    try {
      const harness=await RouterTestingHarness.create('/hebraico/reading');
      await harness.fixture.whenStable();
      harness.detectChanges();
      const page=harness.routeNativeElement!;
      await vi.waitFor(()=>{harness.detectChanges();expect(page.querySelector('#reading-results')).toBeTruthy();});
      expect(page.textContent).not.toContain('Gênesis 10:2');
      const progress=harness.routeDebugElement!.injector.get(ProgressService);
      for(const id of ['M-c','H3120','H3315','H4031','H4074','H4902','H8422','H8494']){
        progress.setWordState(id,'learned');
      }
      harness.detectChanges();
      expect(page.textContent).not.toContain('Gênesis 10:2');
      progress.setWordState('H1586','learned');
      await vi.waitFor(()=>{harness.detectChanges();expect(page.textContent).toContain('Gênesis 10:2');});
      const open=Array.from(page.querySelectorAll('article')).find(a=>a.textContent?.includes('Gênesis 10:2'))!;
      open.querySelector<HTMLButtonElement>('bearkhe-lexical-verse button')!.click();
      harness.detectChanges();
      const forms=open.querySelector('bearkhe-lexical-verse .forms')!;
      expect(forms.querySelector('strong')?.textContent?.normalize('NFC')).toBe('בֵּן');
      expect(forms.textContent?.replace(/\s/g,'').normalize('NFC')).toBe('AnálisemorfológicaבֵּןBaselexical·Substantivo·masculino·plural·construto');
      page.querySelector('h1')!.click();
      harness.detectChanges();
      expect(open.querySelector('bearkhe-word-popup')).toBeNull();
      open.querySelector<HTMLButtonElement>('button.text-link')!.click();
      harness.detectChanges();
      await harness.fixture.whenStable();
      harness.detectChanges();
      await vi.waitFor(()=>{harness.detectChanges();expect(page.querySelector('.passage h2')?.textContent).toContain('Gênesis 10');});
    } finally {localStorage.removeItem(key);}
  });

  it('consulta o primeiro lema de Gênesis e abre a entrada portuguesa correspondente', async () => {
    const harness = await RouterTestingHarness.create('/hebraico/reading?book=Gen&chapter=1');
    const page = harness.routeNativeElement!;
    await vi.waitFor(()=>{harness.detectChanges();expect(page.querySelector('.verse button')).toBeTruthy();});
    const vocabularyRequests=()=>fetchData.mock.calls.filter(([url])=>url.pathname.includes('/vocabulary/'));
    expect(vocabularyRequests()).toHaveLength(0);
    const word = page.querySelector<HTMLButtonElement>('.verse button')!;
    expect(word.textContent).toContain('רֵאשִׁ');
    word.click();
    harness.detectChanges();
    expect(page.querySelector('.lookup')?.textContent).toContain('Prefixo · Preposição');
    expect(page.querySelector('.lookup')?.textContent).toContain('Substantivo · feminino · singular · absoluto');
    await vi.waitFor(()=>{harness.detectChanges();expect(page.querySelector('.lookup a[href*="M-b"]')).toBeTruthy();});
    expect(vocabularyRequests().some(([url])=>url.pathname.endsWith('/corpus.json'))).toBe(false);
    page.querySelector('h1')!.click();
    harness.detectChanges();
    expect(page.querySelector('bearkhe-word-popup')).toBeNull();
    word.click();
    harness.detectChanges();
    const sources=page.querySelector<HTMLDetailsElement>('.lookup details')!;
    sources.open=true;
    sources.dispatchEvent(new Event('toggle'));
    await vi.waitFor(()=>{harness.detectChanges();expect(sources.textContent).toContain('chief');});
    const link = page.querySelector<HTMLAnchorElement>('.lookup a[href*="H7225"]')!;
    expect(link.getAttribute('href')).toContain('id=H7225');
    await harness.navigateByUrl(link.getAttribute('href')!);
    await harness.fixture.whenStable();
    harness.detectChanges();
    const repertoire=harness.routeNativeElement!;
    expect(repertoire.querySelector('koine-word-details dialog')?.textContent).toMatch(/H7225/);
    expect(repertoire.querySelector('.vocab-banner')?.textContent).toContain('Vocabulário aprendido');
    expect(repertoire.textContent).not.toContain('Núcleo dos 300');
  });
});
