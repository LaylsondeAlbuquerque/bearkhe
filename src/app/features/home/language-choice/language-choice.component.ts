import {ChangeDetectionStrategy, Component} from '@angular/core';
import {RouterLink} from '@angular/router';
import {languages} from '../../../languages/languages';

@Component({
  selector: 'bearkhe-language-choice',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: ['main { min-height: 100svh; display: grid; place-items: center; }'],
  template: `
    <main aria-label="Escolha o idioma">
      @for (language of available; track language.slug) {
        <a class="button button-primary" [routerLink]="['/', language.slug, 'home']">{{ language.label }}</a>
      }
    </main>
  `
})
export class LanguageChoiceComponent {
  readonly available = languages.filter(language => language.available);
}
