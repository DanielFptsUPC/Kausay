// Tipos de official-domain.mjs para el frontend Angular. El código sigue siendo el mismo módulo que usa el servidor.
export type Level = 0 | 1 | 2 | 3 | 4;

export interface District {
  id: string;
  name: string;
  province: string;
  department: string;
  center: [number, number];
  box?: [number, number, number, number];
}

export interface WarningArea {
  id?: string;
  name: string;
  boundingBox?: number[];
  provinces: { code?: string; name: string; boundingBox?: number[] }[];
}

export interface WarningDay {
  date: string;
  start: string;
  end: string;
  description: string;
  maxLevel?: { code: number };
  areas: WarningArea[];
  districts?: Record<string, number>;
  map?: { url: string; layer: string; parameters?: Record<string, unknown> };
  explicaciones?: { metodo: string; nivel: number; lugar: string; texto: string }[];
}

export interface WarningItem {
  id: string | number;
  number: string | number;
  issuedAt: string;
  retrievedAt: string;
  description: string;
  sourceUrl: string;
  stale?: boolean;
  maxLevel?: { code: number };
  legends?: { code: number; advice?: string; danger?: string }[];
  days?: WarningDay[];
}

export interface Warnings {
  status: string;
  stale?: boolean;
  items: WarningItem[];
  lastSuccessAt: string | null;
  lastIndexAt?: string | null;
  failures?: { id: string | number }[];
}

export interface Station {
  name: string;
  river?: string;
  lat: number;
  lon: number;
  value?: number | null;
  unit: string;
  trend?: 'up' | 'down' | 'flat' | null;
  level?: number;
  stale?: boolean;
  warning?: { level?: number; end: string } | null;
  km?: number;
}

export interface Outlook {
  date: string;
  level: Level;
  name: string;
  exact: boolean;
  start: string | null;
  end: string | null;
  advice: string;
  danger: string;
  warnings: { id: string | number; number: string | number; level: number; start: string; end: string; sourceUrl: string }[];
}

export interface Nowcast {
  level: Level;
  name: string;
  hits: { kind: string; at: string; level: number }[];
  advice: string;
  emittedAt: string;
  sourceUrl: string;
}

export interface HistoryLine { alert?: boolean; text: string }

export const LEVELS: Record<number, string>;
export const RIVER_ALERTS: Record<number, string>;
export const OUTDATED_MS: number;
export const FLOOD_WMS: string;
export const NOWCAST_GRACE_MS: number;

export function normalizedName(value: unknown): string;
export function limaDay(value?: number | string | Date): string;
export function mapImageUrl(day: WarningDay, areas: WarningArea[]): string | null;
export function isOutdated(snapshot: unknown, now?: number): boolean;
export function levelLabel(outlook: Pick<Outlook, 'level' | 'exact' | 'name'>, old?: boolean): string;
export function dayOpen(day: Pick<WarningDay, 'end'>, time: number): boolean;
export function riverLevel(station: Station, now?: number): number;
export function dayName(date: string): string;
export function hourRange(start: string, end: string): string;
export function dayLevel(item: WarningItem, day: WarningDay, district: District): { level: number; exact: boolean };
export function districtOutlook(items: WarningItem[], district: District, options?: { period?: 'today' | 'tomorrow'; date?: string; now?: number }): Outlook;
export function nearestStations(stations: Station[], district: District, count?: number): Station[];
export function riverLine(station: Station, now?: number): string;
export function districtMessage(input: { district: District; today: Outlook; tomorrow: Outlook; stations?: Station[]; url?: string }): string;
export function districtHistory(history: unknown, id: string, now?: number): HistoryLine[];
export function floodMapUrl(box: number[] | undefined | null, width?: number): string | null;
export function districtNowcast(ahora: unknown, id: string, now?: number): Nowcast | null;
