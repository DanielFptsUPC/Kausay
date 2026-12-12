import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EmergencyGrid } from '../../ui/emergency-grid';

@Component({
  selector: 'kausay-emergencia-page',
  imports: [EmergencyGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title" tabindex="-1">Contactos de emergencia</h1>
    <kausay-emergency-grid [large]="true" />
  `
})
export class EmergenciaPage {}
