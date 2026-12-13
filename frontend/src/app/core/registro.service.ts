import { Injectable, signal } from '@angular/core';

export interface RegistroLocal {
  nombre: string;
  provincia: string;
  distrito: string;
  ubigeo: string;
  celular: string;
  registradoEn: string;
}

const SEEN_KEY = 'kausay.registro';
const LIST_KEY = 'kausay.registros';

// Abre la ventana de registro. En el enlace público guarda en el navegador (sin Cloud Run);
// si el backend local responde, también escribe en /api/registro para el lote de SMS.
@Injectable({ providedIn: 'root' })
export class RegistroService {
  readonly open = signal(false);

  show(): void {
    this.open.set(true);
  }

  hide(): void {
    this.open.set(false);
  }

  seen(): boolean {
    try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
  }

  remember(): void {
    try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* sin almacenamiento */ }
  }

  list(): RegistroLocal[] {
    try {
      const raw = localStorage.getItem(LIST_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(r => r && typeof r.celular === 'string') : [];
    } catch {
      return [];
    }
  }

  // Guarda siempre en el navegador. Intenta el API local; si no existe (sitio estático), igual queda registrado.
  async save(entry: Omit<RegistroLocal, 'registradoEn'>): Promise<'local' | 'servidor'> {
    const row: RegistroLocal = { ...entry, registradoEn: new Date().toISOString() };
    this.writeLocal(row);
    this.remember();
    if (await this.postServer(row)) return 'servidor';
    return 'local';
  }

  private writeLocal(row: RegistroLocal): void {
    const next = this.list().filter(r => r.celular.replace(/\D+/g, '') !== row.celular.replace(/\D+/g, ''));
    next.push(row);
    localStorage.setItem(LIST_KEY, JSON.stringify(next.slice(-50)));
  }

  private async postServer(row: RegistroLocal): Promise<boolean> {
    try {
      const response = await fetch('api/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: row.nombre,
          provincia: row.provincia,
          distrito: row.distrito,
          ubigeo: row.ubigeo,
          celular: row.celular
        }),
        signal: AbortSignal.timeout(8000)
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}
