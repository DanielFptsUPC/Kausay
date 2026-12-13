import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { EditionService } from '../core/edition.service';
import { RegistroService } from '../core/registro.service';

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
      if (!this.data.districts().length || this.open() || this.registro.seen()) return;
      this.registro.show();
    });
  }

  protected pickProvince(value: string): void {
    this.provincia.set(value);
    this.distritoId.set('');
  }

  protected close(): void {
    this.registro.remember();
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
    if (!/^9\d{8}$/.test(celular) && !/^51\d{9}$/.test(celular)) {
      return this.data.notify('Escribe un celular peruano de 9 dígitos.');
    }
    this.busy.set(true);
    try {
      const where = await this.registro.save({
        nombre,
        provincia: place.province,
        distrito: place.name,
        ubigeo: place.id,
        celular
      });
      this.data.notify(where === 'servidor' ? 'Datos registrados.' : 'Datos guardados en este dispositivo.');
      this.registro.hide();
    } catch {
      this.data.notify('No se pudieron guardar los datos en este dispositivo.');
    } finally {
      this.busy.set(false);
    }
  }
}
