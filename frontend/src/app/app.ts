import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, skip } from 'rxjs';
import { EditionService } from './core/edition.service';
import { RegistroService } from './core/registro.service';
import { AlertSignup } from './ui/alert-signup';
import { ChatWidget } from './ui/chat-widget';

@Component({
  selector: 'kausay-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, MatIconModule, MatMenuModule, MatToolbarModule, AlertSignup, ChatWidget],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private readonly registro = inject(RegistroService);
  protected readonly links = [
    { path: '/inicio', label: 'Inicio', icon: 'home', alert: false },
    { path: '/quienes-somos', label: '¿Por qué Kawsay?', icon: 'groups', alert: false },
    { path: '/emergencia', label: 'Contactos de emergencia', icon: 'call', alert: true }
  ];

  constructor() {
    inject(EditionService).init();
    // Al cambiar de sección, el lector de pantalla y el teclado empiezan por el título nuevo.
    inject(Router).events.pipe(filter(event => event instanceof NavigationEnd), skip(1), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => setTimeout(() => document.querySelector<HTMLElement>('.page-title')?.focus({ preventScroll: true })));
  }

  protected skip(event: Event): void {
    event.preventDefault();
    document.getElementById('main')?.focus();
  }

  protected openRegistro(event: Event): void {
    event.preventDefault();
    this.registro.show();
  }
}
