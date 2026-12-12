import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { dayName, hourRange, LEVELS, levelLabel, riverLevel, riverLine, type Station } from '@shared/official-domain.mjs';
import { EditionService, type AidPoint } from '../../core/edition.service';
import { clock, shortDay, stamp, unique, upper } from '../../core/format';
import { EmergencyGrid } from '../../ui/emergency-grid';
import { LevelCard, type CardLevel } from '../../ui/level-card';
import { DistrictMapPanel } from './district-map';
import { FloodPanel } from './flood-panel';
import { WarningCard } from './warning-card';

const DOWNLOADS = [
  { href: 'data/v1/avisos.csv', label: 'CSV · nivel por distrito y día' },
  { href: 'data/v1/boletin.txt', label: 'Boletín de texto' },
  { href: 'data/v1/avisos.json', label: 'JSON · avisos' },
  { href: 'data/v1/rios.json', label: 'JSON · ríos' }
];
const SENAMHI = [
  { href: 'https://www.gob.pe/9323-consultar-los-avisos-meteorologicos-mas-recientes-en-peru', label: 'Avisos meteorológicos' },
  { href: 'https://www.senamhi.gob.pe/?p=aviso-24H', label: 'Lluvias: próximas 24 horas' },
  { href: 'https://www.senamhi.gob.pe/main.php?dp=piura&p=reportes-nowcasting', label: 'Muy corto plazo · Piura y Tumbes' }
];

@Component({
  selector: 'kausay-avisos-page',
  imports: [MatButtonModule, MatExpansionModule, MatFormFieldModule, MatIconModule, MatSelectModule, EmergencyGrid, LevelCard, DistrictMapPanel, FloodPanel, WarningCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './avisos-page.html',
  styleUrl: './avisos-page.scss'
})
export class AvisosPage {
  protected readonly data = inject(EditionService);
  protected readonly downloads = DOWNLOADS;
  protected readonly senamhi = SENAMHI;

  protected readonly outlooks = computed(() => {
    const old = this.data.old();
    return [{ label: 'Hoy', outlook: this.data.today() }, { label: 'Mañana', outlook: this.data.tomorrow() }].flatMap(({ label, outlook }) => {
      if (!outlook) return [];
      return [{
        label,
        level: (old && !outlook.level ? 'unknown' : outlook.level) as CardLevel,
        badge: levelLabel(outlook, old),
        when: upper(dayName(outlook.date)) + (outlook.level && outlook.start && outlook.end ? ' · ' + hourRange(outlook.start, outlook.end) : ''),
        advice: outlook.level ? outlook.advice : '',
        numbers: unique(outlook.warnings.map(w => w.number)).join(', '),
        href: outlook.warnings[0]?.sourceUrl ?? ''
      }];
    });
  });

  protected readonly nowcast = computed(() => {
    const n = this.data.nowcast();
    if (!n) return null;
    return { ...n, hitsText: n.hits.map(h => (h.kind === 'ahora' ? 'Ahora' : clock(h.at)) + ': ' + LEVELS[h.level].toLowerCase()).join(' · '), time: clock(n.emittedAt) };
  });

  private readonly river = (station: Station) => ({
    text: riverLine(station, this.data.now()) + (station.km == null ? '' : ' · ' + station.km + ' km'),
    level: riverLevel(station, this.data.now()),
    stale: Boolean(station.stale)
  });
  protected readonly nearRivers = computed(() => this.data.near().map(this.river));
  protected readonly allRivers = computed(() => this.data.rios().stations.map(this.river));

  protected readonly aidView = computed(() => this.data.aidPoints().map((p: AidPoint) => ({
    ...p,
    when: [p.hasta ? 'Hasta el ' + shortDay(p.hasta) : '', p.horario || ''].filter(Boolean).join(' · '),
    address: p.direccion ? p.direccion + (p.referencia ? ' · ' + p.referencia : '') : ''
  })));
  protected readonly aidLink = computed(() => {
    const link = this.data.aidPoints()[0]?.enlace;
    return link?.startsWith('https://cercaperu.com/') ? link : 'https://cercaperu.com/';
  });

  protected readonly whatsapp = computed(() => 'https://wa.me/?text=' + encodeURIComponent(this.data.shareMessage()));
  protected readonly stamp = stamp;
}
