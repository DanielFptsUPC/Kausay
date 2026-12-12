import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { dayName, hourRange, LEVELS, mapImageUrl, normalizedName, type WarningDay, type WarningItem } from '@shared/official-domain.mjs';
import { EditionService } from '../../core/edition.service';
import { stamp, upper } from '../../core/format';

// Mapa oficial de un día: la imagen se pide solo al abrir el panel.
@Component({
  selector: 'kausay-daily-map',
  imports: [MatExpansionModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-expansion-panel class="panel">
      <mat-expansion-panel-header><mat-panel-title>Mapa oficial del día</mat-panel-title></mat-expansion-panel-header>
      <ng-template matExpansionPanelContent>
        @if (failed()) {
          <p class="map-error" role="status">El mapa no respondió.</p>
        } @else {
          <img [src]="src()" [alt]="alt()" (error)="failed.set(true)">
        }
      </ng-template>
    </mat-expansion-panel>
  `,
  styles: `
    img { display: block; width: min(100%, 640px); height: auto; min-height: 160px; border-radius: 12px; }
    .map-error { color: #874600; }
  `
})
export class DailyMap {
  readonly src = input.required<string>();
  readonly alt = input.required<string>();
  protected readonly failed = signal(false);
}

@Component({
  selector: 'kausay-warning-card',
  imports: [MatButtonModule, MatCardModule, MatExpansionModule, MatIconModule, DailyMap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-card appearance="outlined" class="warning-card">
      <mat-card-header>
        <h2 mat-card-title>Lluvias · Aviso {{ item().number }}</h2>
        @if (item().stale) { <span class="warning-stale">Copia sin actualizar</span> }
      </mat-card-header>
      <mat-card-content>
        @for (row of rows(); track row.date) {
          <section class="warning-day">
            <h3>{{ row.title }}</h3>
            <p class="day-level" [attr.data-level]="row.level">{{ row.levelText }}</p>
            @if (row.explanation) { <p class="plain-text"><span class="ai-tag">IA</span>{{ row.explanation }}</p> }
            <p>{{ row.description }}</p>
            @if (row.image) { <kausay-daily-map [src]="row.image" [alt]="row.alt" /> }
          </section>
        }
        <a matButton="filled" class="open" [href]="item().sourceUrl" target="_blank" rel="noopener noreferrer"><mat-icon>map</mat-icon>Abrir aviso en SENAMHI</a>
        <mat-expansion-panel class="panel">
          <mat-expansion-panel-header><mat-panel-title>Texto de SENAMHI</mat-panel-title></mat-expansion-panel-header>
          <p>{{ item().description }}</p>
        </mat-expansion-panel>
        <p class="meta">Emitido {{ stamp(item().issuedAt) }} · Consultado {{ stamp(item().retrievedAt) }}</p>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    :host { display: block; margin-bottom: 16px; }
    mat-card-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 16px 16px 0; }
    .warning-stale { color: #874600; font-weight: 700; }
    mat-card-content { padding: 8px 16px 16px; }
    .warning-day { padding: 14px 0; border-top: 1px solid var(--mat-sys-outline-variant); }
    h3 { margin: 0 0 8px; font-size: 1.1rem; }
    p { margin: 8px 0; }
    .day-level { font-weight: 700; &[data-level='4'] { color: var(--k-level-4); } &[data-level='3'] { color: #8a4300; } &[data-level='2'] { color: #6b5200; } }
    .plain-text { padding: 10px 12px; border-radius: 8px; background: var(--mat-sys-surface-container); }
    .ai-tag { display: inline-block; margin-right: 8px; padding: 0 6px; border-radius: 4px; background: var(--k-ink); color: #fff; font-size: .75rem; font-weight: 700; vertical-align: 1px; }
    .open { margin: 8px 0 12px; }
    .meta { font-size: .85rem; color: var(--mat-sys-on-surface-variant); }
  `
})
export class WarningCard {
  private readonly data = inject(EditionService);
  readonly item = input.required<WarningItem>();
  readonly days = input.required<{ day: WarningDay; level: number; exact: boolean }[]>();
  protected readonly stamp = stamp;

  protected readonly rows = computed(() => {
    const district = this.data.district();
    if (!district) return [];
    return this.days().map(({ day, level, exact }) => {
      const areas = day.areas.filter(a => a.name === district.department).map(a => {
        const provinces = a.provinces.filter(p => normalizedName(p.name) === normalizedName(district.province));
        return { ...a, boundingBox: provinces[0]?.boundingBox || a.boundingBox };
      });
      // Explicación de IA solo si es del mismo departamento y nivel que el distrito y pasó el validador.
      const explanation = (day.explicaciones ?? []).find(x => x.metodo === 'gemini' && x.nivel === level && x.lugar === district.department)?.texto ?? '';
      return {
        date: day.date, level, explanation, description: day.description,
        title: upper(dayName(day.date)) + ' · ' + hourRange(day.start, day.end),
        levelText: district.name + ': ' + (exact ? '' : 'hasta ') + LEVELS[level].toLowerCase(),
        image: mapImageUrl(day, areas),
        alt: 'Mapa de peligro de SENAMHI, ' + dayName(day.date)
      };
    });
  });
}
