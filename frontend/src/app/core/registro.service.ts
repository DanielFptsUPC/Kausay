import { Injectable, signal } from '@angular/core';

// Abre la ventana de registro para avisos al celular (primera visita o enlace del pie).
@Injectable({ providedIn: 'root' })
export class RegistroService {
  readonly open = signal(false);

  show(): void {
    this.open.set(true);
  }

  hide(): void {
    this.open.set(false);
  }
}
