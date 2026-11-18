import {TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {RouterTestingHarness} from '@angular/router/testing';
import {readFileSync} from 'node:fs';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {routes} from './app.routes';
import {ContentService} from './content/content.service';

describe('Entrada do Bearkhe e links gregos', () => {
  const fetchData = vi.fn(async (url: URL) => {
    const path = url.pathname.slice(url.pathname.indexOf('/data/') + 1);
    const data = readFileSync(path, 'utf8');
    return {ok: true, json: async () => JSON.parse(data)};
  });

  beforeEach(() => {
    fetchData.mockClear();
    vi.stubGlobal('fetch', fetchData);
    TestBed.configureTestingModule({providers: [provideRouter(routes)]});
  });
  afterEach(() => vi.unstubAllGlobals());

  it('abre somente a escolha de grego e carrega a formação ao entrar', async () => {
    const harness = await RouterTestingHarness.create('/');
    const page = harness.routeNativeElement!;
    const links = page.querySelectorAll('a');
    expect(links.length).toBe(1);
    expect(page.textContent?.trim()).toBe('Grego');
    expect(fetchData).not.toHaveBeenCalled();
    await harness.navigateByUrl(links[0].getAttribute('href')!);
    await TestBed.inject(ContentService).load();
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('koine-home')).toBeTruthy();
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
});
