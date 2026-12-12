import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { districtOutlook, isOutdated, levelLabel, type District, type Outlook, type Warnings } from '@shared/official-domain.mjs';
import { getJson } from '../core/http';
import { LevelCard, type CardLevel } from '../ui/level-card';

interface Banner { label: string; level: CardLevel; badge: string }

// Widget para medios y municipios: <iframe src="widget.html?d=UBIGEO">.
@Component({
  selector: 'kausay-root',
  imports: [LevelCard, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="widget">
      <h1>{{ title() }}</h1>
      <div class="banners" aria-live="polite">
        @for (banner of banners(); track banner.label) {
          <kausay-level-card [level]="banner.level" [title]="banner.label" [badge]="banner.badge" />
        }
        @if (failed()) { <p class="error">Sin conexión con Kawsay.</p> }
      </div>
      <a matButton [href]="link()" target="_blank" rel="noopener">kawsay · datos de SENAMHI<mat-icon iconPositionEnd>open_in_new</mat-icon></a>
    </main>
  `,
  styles: `
    .widget { max-width: 420px; padding: 12px; }
    h1 { margin: 0 0 8px; font-size: 1.15rem; }
    .banners { display: grid; gap: 8px; margin-bottom: 8px; }
  `
})
export class WidgetRoot {
  private readonly id = new URLSearchParams(location.search).get('d') || '200101';
  protected readonly title = signal('Kawsay');
  protected readonly link = signal('./');
  protected readonly banners = signal<Banner[]>([]);
  protected readonly failed = signal(false);

  constructor() {
    void this.render();
    const timer = setInterval(() => void this.render(), 5 * 60 * 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  private async render(): Promise<void> {
    try {
      const [index, { avisos }] = await Promise.all([getJson<District[]>('data/v1/distritos.json'), getJson<{ avisos: Warnings }>('data/v1/edicion.json')]);
      const district = index.find(d => d.id === this.id) ?? index[0];
      if (!avisos.lastSuccessAt) throw Error('Sin consulta completa a SENAMHI');
      const old = isOutdated(avisos);
      const banner = (label: string, outlook: Outlook): Banner => ({ label, level: (old && !outlook.level ? 'unknown' : outlook.level) as CardLevel, badge: levelLabel(outlook, old) });
      this.title.set(district.name + ' · ' + district.province);
      this.link.set('./?d=' + encodeURIComponent(district.id));
      this.banners.set([banner('Hoy', districtOutlook(avisos.items, district)), banner('Mañana', districtOutlook(avisos.items, district, { period: 'tomorrow' }))]);
      this.failed.set(false);
    } catch {
      this.banners.set([]);
      this.failed.set(true);
    }
  }
}
