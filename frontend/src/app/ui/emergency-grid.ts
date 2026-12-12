import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EMERGENCY_CONTACTS } from '@shared/chat.mjs';

const ICONS: Record<string, string> = { '115': 'emergency', '116': 'local_fire_department', '106': 'medical_services', '105': 'local_police' };

// Teléfonos de emergencia: los mismos que usa el asistente al responder.
@Component({
  selector: 'kausay-emergency-grid',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul [class.large]="large()">
      @for (contact of contacts; track contact.number) {
        <li>
          <a [href]="'tel:' + contact.number" [attr.aria-label]="'Llamar al ' + contact.number + ', ' + contact.name">
            <mat-icon aria-hidden="true">{{ icons[contact.number] }}</mat-icon>
            <strong>{{ contact.number }}</strong>
            <span>{{ contact.name }}</span>
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    :host { display: block; }
    ul { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 0; padding: 0; list-style: none; }
    a {
      position: relative; display: flex; flex-direction: column; justify-content: flex-end; height: 100%; min-height: 88px; padding: 12px 16px;
      border: 1px solid var(--mat-sys-outline-variant); border-radius: 16px; background: var(--mat-sys-surface-container-lowest);
      color: var(--mat-sys-on-surface-variant); text-decoration: none;
      &:hover { background: var(--mat-sys-surface-container); }
    }
    strong { font-size: 1.75rem; line-height: 1.15; letter-spacing: -1px; color: var(--mat-sys-on-surface); }
    mat-icon { position: absolute; top: 12px; right: 12px; color: var(--mat-sys-primary); }
    li:first-child a { border-color: var(--k-level-4); strong, mat-icon { color: var(--k-level-4); } }
    .large a { min-height: 140px; padding: 18px 20px; }
    .large strong { font-size: 2.6rem; }
    .large span { font-size: 1.1rem; }
    .large mat-icon { top: 16px; right: 16px; width: 36px; height: 36px; font-size: 36px; }
    @media (min-width: 640px) { ul { grid-template-columns: repeat(4, 1fr); } }
  `
})
export class EmergencyGrid {
  readonly large = input(false);
  protected readonly contacts = EMERGENCY_CONTACTS;
  protected readonly icons = ICONS;
}
