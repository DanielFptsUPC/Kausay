import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { getJson } from '../../core/http';
import { safeUrl } from '../../core/format';

interface Source {
  id: string; name: string; kind: string; role: string; description: string;
  coverage: string; access: string; integration: string; url: string;
}

@Component({
  selector: 'kausay-fuentes-page',
  imports: [MatButtonModule, MatCardModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fuentes-page.html',
  styleUrl: './fuentes-page.scss'
})
export class FuentesPage {
  protected readonly loaded = signal<Source[] | null>(null);
  protected readonly failed = signal(false);
  protected readonly sources = computed(() => (this.loaded() ?? []).map(source => ({
    ...source,
    official: source.kind === 'Oficial',
    integration: source.id === 'senamhi-avisos' ? 'Automática cada 15 minutos' : source.integration,
    link: safeUrl(source.url)
  })));

  constructor() {
    getJson<Source[]>('data/v1/fuentes.json').then(list => this.loaded.set(list), () => this.failed.set(true));
  }
}
