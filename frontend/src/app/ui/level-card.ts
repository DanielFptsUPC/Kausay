import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

export type CardLevel = 0 | 1 | 2 | 3 | 4 | 'unknown';
const ICONS: Record<string, string> = { '0': 'check_circle', '1': 'check_circle', '2': 'info', '3': 'warning', '4': 'error', unknown: 'help' };

// Tarjeta con franja de color según el nivel de aviso: el color acompaña al texto y al ícono, nunca va solo.
@Component({
  selector: 'kausay-level-card',
  imports: [MatCardModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-card appearance="outlined" class="level-card" [attr.data-level]="level()">
      <header class="level-banner">
        <mat-icon aria-hidden="true">{{ icon() }}</mat-icon>
        <strong>{{ title() }}</strong>
        @if (badge()) { <span class="level-badge">{{ badge() }}</span> }
      </header>
      <mat-card-content class="level-body"><ng-content /></mat-card-content>
    </mat-card>
  `,
  styles: `
    :host { display: block; }
    .level-card { overflow: hidden; --level-bg: var(--k-level-0); --level-fg: #fff; }
    .level-card[data-level='1'] { --level-bg: var(--k-level-1); }
    .level-card[data-level='2'] { --level-bg: var(--k-level-2); --level-fg: #2b2100; }
    .level-card[data-level='3'] { --level-bg: var(--k-level-3); }
    .level-card[data-level='4'] { --level-bg: var(--k-level-4); }
    .level-card[data-level='unknown'] { --level-bg: var(--mat-sys-surface-container-high); --level-fg: var(--mat-sys-on-surface); }
    .level-banner { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; padding: 12px 16px; background: var(--level-bg); color: var(--level-fg); font-size: 1.15rem; }
    .level-banner strong { font-weight: 700; }
    .level-badge { margin-left: auto; font-weight: 700; }
    .level-body { padding: 14px 16px 16px; }
  `
})
export class LevelCard {
  readonly level = input.required<CardLevel>();
  readonly title = input.required<string>();
  readonly badge = input('');
  readonly icon = computed(() => ICONS[String(this.level())]);
}
