import { computed, inject, Injectable, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { districtAt, prepare, type Polygon, type PreparedPart } from '@shared/geo.mjs';
import {
  dayLevel, dayOpen, districtHistory, districtMessage, districtNowcast, districtOutlook, isOutdated, nearestStations,
  type District, type Station, type WarningDay, type WarningItem, type Warnings
} from '@shared/official-domain.mjs';
import { stamp, unique } from './format';
import { getJson } from './http';

export interface Rivers { stations: Station[]; stale?: boolean; lastSuccessAt?: string | null }
export interface AidPoint {
  distrito: string; nombre: string; verificado?: boolean; direccion?: string; referencia?: string;
  hasta?: string; horario?: string; recibe?: string[]; enlace?: string;
}
interface Edition { avisos: Warnings; rios: Rivers; ahora?: unknown }
export interface DistrictShape { id: string; polygons: Polygon[]; shape: PreparedPart[] }
export interface DistrictGroup { label: string; districts: District[] }
export interface WarningRow { item: WarningItem; days: { day: WarningDay; level: number; exact: boolean }[] }

const DEFAULT = '200101', KEY = 'kausay.district', REFRESH_MS = 60000;
const markStale = (snapshot: Rivers): Rivers => ({ ...snapshot, stations: snapshot.stations.map(station => ({ ...station, stale: true })) });

// Estado de la pantalla de avisos: una sola descarga de la edición para toda la aplicación.
@Injectable({ providedIn: 'root' })
export class EditionService {
  private readonly snack = inject(MatSnackBar);
  private started = false;
  private shapes?: Promise<DistrictShape[]>;

  readonly districts = signal<District[]>([]);
  readonly loadError = signal(false);
  readonly avisos = signal<Warnings>({ status: 'never', items: [], lastSuccessAt: null });
  readonly rios = signal<Rivers>({ stations: [] });
  readonly ahora = signal<unknown>(null);
  readonly past = signal<unknown>(null);
  readonly aid = signal<{ puntos: AidPoint[]; consultadoEn?: string | null } | null>(null);
  readonly districtId = signal(DEFAULT);
  readonly now = signal(Date.now());

  readonly district = computed(() => this.districts().find(d => d.id === this.districtId()) ?? null);
  readonly groups = computed<DistrictGroup[]>(() => {
    const label = (d: District) => d.department + ' · ' + d.province;
    const all = this.districts();
    return unique(all.map(label)).map(group => ({
      label: group,
      districts: all.filter(d => label(d) === group).sort((a, b) => a.name.localeCompare(b.name, 'es'))
    }));
  });

  readonly ready = computed(() => Boolean(this.avisos().lastSuccessAt));
  readonly old = computed(() => isOutdated(this.avisos(), this.now()));
  // Sin una consulta completa o reciente no se afirma «Sin aviso».
  readonly uncertain = computed(() => {
    const avisos = this.avisos();
    return (avisos.status !== 'never' && this.old()) || ['error', 'partial', 'disabled'].includes(avisos.status);
  });
  readonly statusText = computed(() => {
    const avisos = this.avisos();
    if (avisos.status === 'partial') return 'Actualización incompleta · ' + (avisos.failures?.length || 0) + ' aviso(s) pendientes';
    if (this.uncertain()) return avisos.lastSuccessAt ? 'Sin actualizar desde ' + stamp(avisos.lastSuccessAt) : 'Sin conexión con SENAMHI';
    return avisos.lastSuccessAt ? 'Consultado ' + stamp(avisos.lastSuccessAt) : 'Consultando SENAMHI…';
  });

  readonly today = computed(() => this.outlook('today'));
  readonly tomorrow = computed(() => this.outlook('tomorrow'));
  readonly near = computed(() => {
    const district = this.district();
    return district ? nearestStations(this.rios().stations, district) : [];
  });
  readonly nowcast = computed(() => {
    const district = this.district();
    return district ? districtNowcast(this.ahora(), district.id, this.now()) : null;
  });
  readonly history = computed(() => {
    const district = this.district();
    return district ? districtHistory(this.past(), district.id, this.now()) : [];
  });
  readonly aidPoints = computed(() => (this.aid()?.puntos ?? []).filter(p => p.distrito === this.districtId()));
  readonly warnings = computed<WarningRow[]>(() => {
    const district = this.district();
    if (!district) return [];
    const time = this.now();
    return this.avisos().items
      .map(item => ({
        item,
        days: (item.days ?? []).filter(day => dayOpen(day, time)).map(day => ({ day, ...dayLevel(item, day, district) })).filter(x => x.level >= 2)
      }))
      .filter(row => row.days.length);
  });
  readonly shareUrl = computed(() => location.origin + location.pathname + '?d=' + this.districtId());
  readonly shareMessage = computed(() => {
    const district = this.district();
    if (!district || !this.ready() || this.old()) return this.shareUrl();
    return districtMessage({ district, today: this.today()!, tomorrow: this.tomorrow()!, stations: this.near().slice(0, 2), url: this.shareUrl() });
  });

  private outlook(period: 'today' | 'tomorrow') {
    const district = this.district();
    return district ? districtOutlook(this.avisos().items, district, { period, now: this.now() }) : null;
  }

  async init(): Promise<void> {
    if (this.started) return;
    this.started = true;
    try { this.districts.set(await getJson<District[]>('data/v1/distritos.json')); } catch { this.loadError.set(true); return; }
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch { /* sin almacenamiento */ }
    this.pick(new URLSearchParams(location.search).get('d') || saved || DEFAULT, false);
    // Sin antecedentes o acopios la página funciona igual: solo no muestra esas secciones.
    getJson('data/v1/antecedentes.json').then(data => this.past.set(data), () => {});
    getJson<{ puntos: AidPoint[] }>('data/v1/ayuda.json').then(data => this.aid.set(data), () => {});
    await this.update();
    setInterval(() => void this.update(), REFRESH_MS);
  }

  pick(id: string, remember = true): void {
    const all = this.districts();
    const found = all.find(d => d.id === id) ?? all.find(d => d.id === DEFAULT) ?? all[0];
    if (!found) return;
    this.districtId.set(found.id);
    if (!remember) return;
    try { localStorage.setItem(KEY, found.id); } catch { /* sin almacenamiento: solo no se recuerda */ }
    history.replaceState(null, '', '?d=' + found.id + location.hash);
  }

  async update(): Promise<void> {
    try {
      const edition = await getJson<Edition>('data/v1/edicion.json');
      if (!Array.isArray(edition.avisos?.items) || !Array.isArray(edition.rios?.stations)) throw Error('Edición inválida');
      this.avisos.set(edition.avisos);
      this.ahora.set(edition.ahora ?? null);
      this.rios.set(isOutdated(edition.rios) ? markStale(edition.rios) : edition.rios);
    } catch {
      this.avisos.update(a => ({ ...a, status: 'error', stale: true, items: a.items.map(i => ({ ...i, stale: true })) }));
      this.rios.update(markStale);
    }
    this.now.set(Date.now());
  }

  // Los límites distritales pesan: se piden solo para el mapa, el contorno de inundación y «usar mi ubicación».
  limits(): Promise<DistrictShape[]> {
    this.shapes ??= getJson<{ id: string; polygons: Polygon[] }[]>('data/v1/limites.json', 60000)
      .then(list => list.map(s => ({ ...s, shape: prepare(s.polygons) })))
      .catch(error => { this.shapes = undefined; throw error; });
    return this.shapes;
  }

  notify(text: string): void {
    this.snack.open(text, undefined, { duration: 4000 });
  }

  async copyLink(): Promise<void> {
    try { await navigator.clipboard.writeText(this.shareUrl()); this.notify('Enlace copiado'); } catch { this.notify(this.shareUrl()); }
  }

  locate(): void {
    if (!navigator.geolocation) return this.notify('Tu navegador no comparte la ubicación.');
    navigator.geolocation.getCurrentPosition(async position => {
      try {
        const hit = districtAt(await this.limits(), [position.coords.longitude, position.coords.latitude]);
        if (hit) this.pick(hit.id); else this.notify('Tu ubicación está fuera de Piura y Tumbes.');
      } catch { this.notify('No pudimos cargar los límites distritales.'); }
    }, () => this.notify('No pudimos obtener tu ubicación.'), { timeout: 10000, maximumAge: 600000 });
  }
}
