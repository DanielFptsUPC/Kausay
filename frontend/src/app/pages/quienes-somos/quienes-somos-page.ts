import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'kausay-quienes-somos-page',
  imports: [MatButtonModule, MatExpansionModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quienes-somos-page.html',
  styleUrl: './quienes-somos-page.scss'
})
export class QuienesSomosPage {
  protected readonly team = [
    { name: 'Daniel', surname: 'Trujillo' },
    { name: 'Kevin', surname: 'Quispe' },
    { name: 'Leonardo', surname: 'Gonzales' },
    { name: 'Kleider', surname: 'Abregu' }
  ];
  protected readonly downloads = ['avisos.csv', 'avisos.json', 'rios.json', 'boletin.txt', 'estado.json'];
  // Dirección completa: el código se pega en otra web.
  protected readonly embed = `<iframe src="${new URL('widget.html?d=200101', document.baseURI).href}" width="320" height="200" title="Kawsay"></iframe>`;
}
