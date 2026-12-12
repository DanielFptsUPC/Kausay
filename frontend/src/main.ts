import { isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { iconProviders } from './app/core/icons';

// widget.html es la misma aplicación en modo reducido: solo el aviso de hoy y mañana, para insertar en otras webs.
async function start(): Promise<void> {
  if (/widget\.html$/.test(location.pathname)) {
    const { WidgetRoot } = await import('./app/widget/widget-root');
    await bootstrapApplication(WidgetRoot, { providers: [provideBrowserGlobalErrorListeners(), iconProviders] });
    return;
  }
  const [{ App }, { appConfig }] = await Promise.all([import('./app/app'), import('./app/app.config')]);
  await bootstrapApplication(App, appConfig);
  // Sin service worker la página funciona igual; solo pierde la copia sin conexión.
  if (!isDevMode() && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

start().catch(error => console.error(error));
