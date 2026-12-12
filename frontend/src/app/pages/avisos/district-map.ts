import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatExpansionModule } from '@angular/material/expansion';
import { districtOutlook } from '@shared/official-domain.mjs';
import { EditionService, type DistrictShape } from '../../core/edition.service';
import { Legend, type LegendItem } from '../../ui/legend';

const WIDTH = 600;
const LEGEND: LegendItem[] = [
  { label: 'Extrema', color: '#f00' },
  { label: 'Fuerte', color: '#ffa500' },
  { label: 'Moderada', color: '#ff0' },
  { label: 'Sin aviso', color: '#dfe4d6' }
];

// Mapa propio de distritos en SVG: sin teselas externas, liviano y disponible sin conexión.
@Component({
  selector: 'kausay-district-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (failed()) {
      <p class="error">No pudimos cargar el mapa.</p>
    } @else if (layout(); as map) {
      <svg [attr.viewBox]="'0 0 ' + map.width + ' ' + map.height" role="img" aria-label="Mapa de distritos de Piura y Tumbes">
        @for (path of paths(); track path.id) {
          <path [attr.d]="path.d" [attr.class]="path.class" fill-rule="evenodd" (click)="data.pick(path.id)"><title>{{ path.label }}</title></path>
        }
      </svg>
    }
  `,
  styles: `
    svg { display: block; width: 100%; height: auto; max-height: 72vh; }
    path { fill: #dfe4d6; stroke: #fff; stroke-width: .6; cursor: pointer; }
    path.level-2 { fill: #ff0; }
    path.level-3 { fill: #ffa500; }
    path.level-4 { fill: #f00; }
    path.selected { stroke: var(--k-ink); stroke-width: 2.5; }
  `
})
export class DistrictMap {
  protected readonly data = inject(EditionService);
  readonly period = input<'today' | 'tomorrow'>('today');
  private readonly shapes = signal<DistrictShape[] | null>(null);
  protected readonly failed = signal(false);

  constructor() {
    this.data.limits().then(list => this.shapes.set(list), () => this.failed.set(true));
  }

  protected readonly layout = computed(() => {
    const shapes = this.shapes();
    if (!shapes) return null;
    const points = shapes.flatMap(s => s.polygons.flat(2));
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const k = Math.cos((minY + maxY) / 2 * Math.PI / 180), scale = WIDTH / ((maxX - minX) * k);
    const xy = ([x, y]: number[]) => ((x - minX) * k * scale).toFixed(1) + ' ' + ((maxY - y) * scale).toFixed(1);
    return {
      width: WIDTH, height: Math.ceil((maxY - minY) * scale),
      shapes: shapes.map(s => ({ id: s.id, d: s.polygons.map(polygon => polygon.map(ring => 'M' + ring.map(xy).join('L') + 'Z').join('')).join('') }))
    };
  });

  protected readonly paths = computed(() => {
    const map = this.layout();
    if (!map || !this.data.ready()) return map?.shapes.map(s => ({ ...s, class: '', label: '' })) ?? [];
    const period = this.period(), selected = this.data.districtId(), now = this.data.now();
    const byId = new Map(this.data.districts().map(d => [d.id, d]));
    const rows = map.shapes.map(shape => {
      const district = byId.get(shape.id);
      const outlook = district ? districtOutlook(this.data.avisos().items, district, { period, now }) : null;
      return {
        ...shape,
        class: 'level-' + (outlook?.level ?? 0) + (shape.id === selected ? ' selected' : ''),
        label: district && outlook ? district.name + ' · ' + (outlook.level && !outlook.exact ? 'hasta ' : '') + outlook.name.toLowerCase() : ''
      };
    });
    // El borde del distrito elegido queda encima.
    return [...rows.filter(r => r.id !== selected), ...rows.filter(r => r.id === selected)];
  });
}

@Component({
  selector: 'kausay-district-map-panel',
  imports: [MatExpansionModule, MatButtonToggleModule, DistrictMap, Legend],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-expansion-panel class="panel">
      <mat-expansion-panel-header><mat-panel-title>Mapa de distritos</mat-panel-title></mat-expansion-panel-header>
      <ng-template matExpansionPanelContent>
        <mat-button-toggle-group class="period" aria-label="Día del mapa" [value]="period()" (change)="period.set($event.value)">
          <mat-button-toggle value="today">Hoy</mat-button-toggle>
          <mat-button-toggle value="tomorrow">Mañana</mat-button-toggle>
        </mat-button-toggle-group>
        <kausay-district-map [period]="period()" />
        <kausay-legend [items]="legend" />
      </ng-template>
    </mat-expansion-panel>
  `,
  styles: `.period { margin: 4px 0 12px; }`
})
export class DistrictMapPanel {
  protected readonly period = signal<'today' | 'tomorrow'>('today');
  protected readonly legend = LEGEND;
}
