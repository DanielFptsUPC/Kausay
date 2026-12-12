import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'kausay-quienes-somos-page',
  imports: [MatCardModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title" tabindex="-1">¿Quiénes somos?</h1>
    <p class="lead">Kausay muestra el aviso oficial de lluvia de tu distrito y el estado de los ríos en Piura y Tumbes. Los datos son de SENAMHI.</p>
    <div class="about-grid">
      <mat-card appearance="outlined">
        <mat-card-content>
          <mat-icon aria-hidden="true">map</mat-icon>
          <h2>Nivel por distrito</h2>
          <p>El más alto de los polígonos de aviso de SENAMHI que tocan el distrito. Sin polígonos, se usa la lista de provincias del aviso y el nivel se muestra como «hasta».</p>
        </mat-card-content>
      </mat-card>
      <mat-card appearance="outlined">
        <mat-card-content>
          <mat-icon aria-hidden="true">water</mat-icon>
          <h2>Ríos</h2>
          <p>Último dato horario de las estaciones de SENAMHI en Piura y Tumbes, con sus umbrales y avisos hidrológicos. La tendencia compara con seis horas antes.</p>
        </mat-card-content>
      </mat-card>
      <mat-card appearance="outlined">
        <mat-card-content>
          <mat-icon aria-hidden="true">forum</mat-icon>
          <h2>Asistente</h2>
          <p>Contesta por texto o audio con los avisos y ríos de SENAMHI. Sin internet, usa los últimos datos guardados en tu celular.</p>
        </mat-card-content>
      </mat-card>
      <mat-card appearance="outlined">
        <mat-card-content>
          <mat-icon aria-hidden="true">dataset</mat-icon>
          <h2>Datos abiertos</h2>
          <p>
            <a href="data/v1/avisos.csv">avisos.csv</a> · <a href="data/v1/avisos.json">avisos.json</a> · <a href="data/v1/rios.json">rios.json</a> ·
            <a href="data/v1/boletin.txt">boletin.txt</a> · <a href="data/v1/estado.json">estado.json</a>. Fuente: SENAMHI. Licencia CC BY 4.0, citando a SENAMHI y Kausay.
          </p>
        </mat-card-content>
      </mat-card>
      <mat-card appearance="outlined">
        <mat-card-content>
          <mat-icon aria-hidden="true">code</mat-icon>
          <h2>En tu web</h2>
          <p><code>&lt;iframe src="widget.html?d=200101" width="320" height="200" title="Kausay"&gt;&lt;/iframe&gt;</code></p>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: `
    .lead { margin: 0 0 20px; max-width: 60ch; font-size: 1.1rem; }
    .about-grid { display: grid; gap: 14px; }
    @media (min-width: 640px) { .about-grid { grid-template-columns: repeat(2, 1fr); } }
    @media (min-width: 900px) { .about-grid { grid-template-columns: repeat(3, 1fr); } }
    mat-icon { margin-bottom: 8px; color: var(--mat-sys-primary); }
    h2 { margin: 0 0 6px; font-size: 1.15rem; }
    p { margin: 0; }
    code { overflow-wrap: anywhere; }
  `
})
export class QuienesSomosPage {}
