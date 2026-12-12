import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { floodMapUrl } from '@shared/official-domain.mjs';
import { EditionService } from '../../core/edition.service';
import { Legend, type LegendItem } from '../../ui/legend';

const LEGEND: LegendItem[] = [
  { label: 'Muy alto', color: '#ff2600' },
  { label: 'Alto', color: '#ffbb00' },
  { label: 'Medio', color: '#ffff73' },
  { label: 'Bajo', color: '#38a800' }
];

// Riesgo de inundación con El Niño (CENEPRED · Geo Perú). La imagen se pide solo con el panel abierto y cambia con el distrito.
@Component({
  selector: 'kausay-flood-panel',
  imports: [MatExpansionModule, MatButtonModule, MatIconModule, Legend],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-expansion-panel class="panel" (opened)="open.set(true)">
      <mat-expansion-panel-header><mat-panel-title>Riesgo de inundación con El Niño</mat-panel-title></mat-expansion-panel-header>
      <ng-template matExpansionPanelContent>
        @if (failed()) {
          <p class="map-error" role="status">El mapa no respondió.</p>
        } @else if (url(); as src) {
          <div class="flood-map">
            <img [src]="src" [alt]="'Riesgo de inundación con El Niño en ' + data.district()?.name" (error)="failed.set(true)">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path [attr.d]="outline()" /></svg>
          </div>
        }
        <kausay-legend [items]="legend" />
        <a matButton href="https://visor.geoperu.gob.pe/" target="_blank" rel="noopener noreferrer">
          CENEPRED · Geo Perú<mat-icon iconPositionEnd>open_in_new</mat-icon>
        </a>
      </ng-template>
    </mat-expansion-panel>
  `,
  styles: `
    .flood-map { position: relative; width: min(100%, 640px); }
    img { display: block; width: 100%; height: auto; border-radius: 12px; }
    svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    path { fill: none; stroke: #10233f; stroke-width: 3; vector-effect: non-scaling-stroke; }
    .map-error { color: #874600; }
  `
})
export class FloodPanel {
  protected readonly data = inject(EditionService);
  protected readonly legend = LEGEND;
  protected readonly open = signal(false);
  protected readonly failed = signal(false);
  protected readonly outline = signal('');
  protected readonly url = computed(() => floodMapUrl(this.data.district()?.box));

  constructor() {
    // Contorno del distrito sobre la imagen, con el mismo recuadro que se pidió a Geo Perú.
    effect(() => {
      const url = this.url(), id = this.data.districtId();
      this.failed.set(false);
      this.outline.set('');
      if (!this.open() || !url) return;
      const [w, s, e, n] = new URL(url).searchParams.get('bbox')!.split(',').map(Number);
      const xy = ([x, y]: number[]) => ((x - w) / (e - w) * 100).toFixed(2) + ' ' + ((n - y) / (n - s) * 100).toFixed(2);
      this.data.limits().then(list => {
        const shape = list.find(item => item.id === id);
        if (shape && this.data.districtId() === id) this.outline.set(shape.polygons.map(p => p.map(r => 'M' + r.map(xy).join('L') + 'Z').join('')).join(''));
      }, () => {});
    });
  }
}
