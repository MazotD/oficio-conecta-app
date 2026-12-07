import { CurrencyPipe } from '@angular/common';
import { Component, inject, Input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

import { ServicioPublico } from '../../models/service';
import { SolicitarServicio } from './solicitar-servicio';
import { InfoCard } from '../shared/info-card';

@Component({
  selector: 'app-service-card',
  standalone: true,
  imports: [InfoCard, CurrencyPipe, MatButtonModule, MatDialogModule],
  template: `
    <app-info-card [titulo]="servicio.nombre" [etiqueta]="servicio.oficio">
      <p class="descripcion">{{ servicio.descripcion }}</p>

      <div class="datos">
        <span><strong>Profesional:</strong> {{ servicio.profesional }}</span>
        <span><strong>Ubicación:</strong> {{ servicio.ubicacion }}</span>

        @if (servicio.sectores.length) {
          <span>
            <strong>Sectores de atención:</strong>
            {{ servicio.sectores.join(', ') }}
          </span>
        }
      </div>

      <div class="pie">
        <strong class="precio">{{ servicio.precio | currency:'USD' }}</strong>

        <button
          type="button"
          matButton="filled"
          class="contactar"
          (click)="abrirSolicitud()">
          Contratar profesional
        </button>
      </div>
    </app-info-card>
  `,
  styles: [`
    :host {
      display: flex;
      min-width: 0;
    }

    .descripcion {
      color: var(--color-texto-secundario);
      line-height: 1.6;
      overflow-wrap: anywhere;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 3;
      overflow: hidden;
    }

    .datos {
      display: grid;
      gap: 0.45rem;
      margin-bottom: 1.25rem;
    }

    .pie {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-top: auto;
      padding-top: 1rem;
      border-top: 1px solid var(--color-borde);
    }

    .precio {
      font-size: 1.25rem;
    }

    .contactar {
      --mat-button-filled-container-color: var(--color-mostaza);
      --mat-button-filled-label-text-color: var(--color-cafe);
      --mat-button-filled-container-shape: 0.6rem;
    }
  `]
})
export class ServiceCard {
  @Input({ required: true }) servicio!: ServicioPublico;

  private dialogo = inject(MatDialog);

  abrirSolicitud(): void {
    this.dialogo.open(SolicitarServicio, {
      width: '32rem',
      data: this.servicio
    });
  }
}