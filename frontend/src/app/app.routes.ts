import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'inicio', title: 'Kausay · Lluvias por distrito en Piura y Tumbes', loadComponent: () => import('./pages/avisos/avisos-page').then(m => m.AvisosPage) },
  { path: 'quienes-somos', title: '¿Quiénes somos? · Kausay', loadComponent: () => import('./pages/quienes-somos/quienes-somos-page').then(m => m.QuienesSomosPage) },
  { path: 'emergencia', title: 'Contactos de emergencia · Kausay', loadComponent: () => import('./pages/emergencia/emergencia-page').then(m => m.EmergenciaPage) },
  { path: 'fuentes', title: 'Fuentes · Kausay', loadComponent: () => import('./pages/fuentes/fuentes-page').then(m => m.FuentesPage) },
  // Direcciones de versiones anteriores: «¿Es cierto?» ahora es el asistente de la esquina.
  { path: 'avisos', redirectTo: 'inicio' },
  { path: 'proyecto', redirectTo: 'quienes-somos' },
  { path: '**', redirectTo: 'inicio' }
];
