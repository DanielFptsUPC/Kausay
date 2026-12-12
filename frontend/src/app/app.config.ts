import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withHashLocation, withInMemoryScrolling } from '@angular/router';
import { iconProviders } from './core/icons';
import { routes } from './app.routes';

// Cada sección tiene su dirección (#/inicio, #/fuentes…): el botón atrás y los enlaces compartidos funcionan.
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withHashLocation(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    iconProviders
  ]
};
