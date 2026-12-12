import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface LegendItem { label: string; color: string }

@Component({
  selector: 'kausay-legend',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="legend">
      @for (item of items(); track item.label) {
        <li><i [style.background]="item.color"></i>{{ item.label }}</li>
      }
    </ul>
  `,
  styles: `
    .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; margin: 12px 0 0; padding: 0; list-style: none; font-size: .9rem; }
    li { display: flex; align-items: center; gap: 6px; }
    i { width: 14px; height: 14px; border: 1px solid #0003; border-radius: 4px; }
  `
})
export class Legend {
  readonly items = input.required<LegendItem[]>();
}
