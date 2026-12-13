import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { EditionService } from '../core/edition.service';
import { RegistroService } from '../core/registro.service';

const KEY = 'kausay.registro';
const TITLE = 'Si necesitas que te enviemos información en tiempo real a tu celular registra los siguientes datos.';

// Ventana de registro para avisos al celular. Se abre sola la primera visita o desde el pie de página.
@Component({
  selector: 'kausay-alert-signup',
  imports: [FormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './alert-signup.html',
  styleUrl: './alert-signup.scss'
})
export class AlertSignup {
  private readonly data = inject(EditionService);
  private readonly registro = inject(RegistroService);
  protected readonly title = TITLE;
  protected readonly open = this.registro.open;
  protected readonly busy = signal(false);
  protected readonly nombre = signal('');
  protected readonly provincia = signal('');
  protected readonly distritoId = signal('');
  protected readonly celular = signal('');

  protected readonly provinces = computed(() => {
    const names = new Set(this.data.districts().map(d => d.province));
    return [...names].sort((a, b) => a.localeCompare(b, 'es'));
  });

  protected readonly districts = computed(() => {
    const province = this.provincia();
    return this.data.districts()
      .filter(d => d.province === province)
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  });

  constructor() {
    effect(() => {
      if (!this.data.districts().length || this.open() || this.seen()) return;
      this.registro.show();
    });
  }

  protected pickProvince(value: string): void {
    this.provincia.set(value);
    this.distritoId.set('');
  }

  protected close(): void {
    this.remember();
    this.registro.hide();
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    const place = this.data.districts().find(d => d.id === this.distritoId());
    const nombre = this.nombre().trim().replace(/\s+/g, ' ');
    const celular = this.celular().replace(/\D+/g, '');
    if (!nombre || !place || !celular) {
      return this.data.notify('Completa todos los datos.');
    }
    this.busy.set(true);
    try {
      const response = await fetch('api/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          provincia: place.province,
          distrito: place.name,
          ubigeo: place.id,
          celular
        }),
        signal: AbortSignal.timeout(15000)
      });
      const json = await response.json().catch(() => null);
      if (!response.ok) {
        this.data.notify(typeof json?.error === 'string' ? json.error : 'No se pudo enviar.');
        return;
      }
      this.data.notify('Datos registrados.');
      this.close();
    } catch {
      this.data.notify('Sin conexión. Intenta de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }

  private seen(): boolean {
    try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
  }

  private remember(): void {
    try { localStorage.setItem(KEY, '1'); } catch { /* sin almacenamiento */ }
  }
}
