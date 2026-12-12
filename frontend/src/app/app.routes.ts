import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'inicio', title: 'Kawsay · Lluvias por distrito en Piura y Tumbes', loadComponent: () => import('./pages/avisos/avisos-page').then(m => m.AvisosPage) },
  { path: 'quienes-somos', title: '¿Por qué Kawsay? · Kawsay', loadComponent: () => import('./pages/quienes-somos/quienes-somos-page').then(m => m.QuienesSomosPage) },
  { path: 'emergencia', title: 'Contactos de emergencia · Kawsay', loadComponent: () => import('./pages/emergencia/emergencia-page').then(m => m.EmergenciaPage) },
  { path: 'fuentes', title: 'Fuentes · Kawsay', loadComponent: () => import('./pages/fuentes/fuentes-page').then(m => m.FuentesPage) },
  // Direcciones de versiones anteriores: «¿Es cierto?» ahora es el asistente de la esquina.
  { path: 'avisos', redirectTo: 'inicio' },
  { path: 'proyecto', redirectTo: 'quienes-somos' },
  { path: '**', redirectTo: 'inicio' }
];
