import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-info-card',
  standalone: true,
  template: `
    <article class="tarjeta">
      @if (etiqueta) {
        <span class="etiqueta">{{ etiqueta }}</span>
      }

      <h3>{{ titulo }}</h3>

      <ng-content></ng-content>
    </article>
  `,
  styles: [`
    :host {
      display: flex;
      flex: 1;
      min-width: 0;
    }

    .tarjeta {
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      width: 100%;
      min-width: 0;
      padding: 1.25rem;
      overflow-wrap: anywhere;
      color: var(--color-cafe);
      background: var(--color-blanco);
      border: 1px solid var(--color-borde);
      border-radius: 0.8rem;
    }

    .etiqueta {
      color: var(--color-texto-secundario);
      font-size: 0.85rem;
      font-weight: 700;
    }

    h3 {
      margin: 0.4rem 0;
      font-size: 1.35rem;
    }
  `]
})
export class InfoCard {
  @Input({ required: true }) titulo!: string;
  @Input() etiqueta = '';
}