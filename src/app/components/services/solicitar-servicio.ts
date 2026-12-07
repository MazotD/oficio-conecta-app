import { formatDate } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
    MAT_DIALOG_DATA,
    MatDialogModule,
    MatDialogRef
} from '@angular/material/dialog';
import { EMPTY, finalize, switchMap } from 'rxjs';

import { ServicioPublico } from '../../models/service';
import { User } from '../../models/User';
import { RequestsJson } from '../../services/requests-json';
import { ServicesJson } from '../../services/services-json';

@Component({
    selector: 'app-solicitar-servicio',
    standalone: true,
    imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule],
    template: `
    <h2 mat-dialog-title class="cabecera">
      {{ enviada() ? 'Solicitud registrada' : 'Contratar profesional' }}
    </h2>

    @if (enviada()) {
      <mat-dialog-content class="contenido">
        <p class="confirmacion" role="status">
          Tu solicitud de <strong>{{ servicio.nombre }}</strong>
          con {{ servicio.profesional }} quedó pendiente para el
          {{ formulario.controls.fechaServicio.value }}.
        </p>
      </mat-dialog-content>

      <mat-dialog-actions align="end" class="pie">
        <button
          type="button"
          matButton="filled"
          class="boton-principal"
          mat-dialog-close>
          Listo
        </button>
      </mat-dialog-actions>
    } @else {
      <form [formGroup]="formulario" (ngSubmit)="enviar()">
        <mat-dialog-content class="contenido">
          <div class="resumen-servicio">
            <strong>{{ servicio.nombre }}</strong>
            <span>Profesional: {{ servicio.profesional }}</span>
          </div>

          <fieldset [disabled]="cargando() || enviando()">
            <label>
              Quién solicita el servicio
              <select formControlName="usuarioId" required>
                <option value="" disabled>Selecciona un usuario</option>

                @for (usuario of usuarios(); track usuario.id) {
                  <option [value]="usuario.id">
                    {{ usuario.nombre }} {{ usuario.apellido }}
                  </option>
                }
              </select>
            </label>

            <label>
              ¿Qué trabajo necesitas?
              <textarea
                formControlName="descripcion"
                rows="3"
                required
                placeholder="Describe el trabajo que necesitas"></textarea>
            </label>

            <label>
              Dirección o sector
              <input
                type="text"
                formControlName="ubicacion"
                required
                placeholder="Ejemplo: Alborada, Guayaquil">
            </label>

            <label>
              Fecha del servicio
              <input
                type="date"
                formControlName="fechaServicio"
                [min]="hoy"
                required>
            </label>
          </fieldset>

          @if (cargando()) {
            <p role="status">Cargando usuarios…</p>
          }

          @if (error()) {
            <p class="error" role="alert">{{ error() }}</p>
          }
        </mat-dialog-content>

        <mat-dialog-actions align="end" class="pie">
          <button
            type="button"
            matButton="outlined"
            class="boton-cancelar"
            mat-dialog-close
            [disabled]="enviando()">
            Cancelar
          </button>

          <button
            type="submit"
            matButton="filled"
            class="boton-principal"
            [disabled]="cargando() || enviando() || usuarios().length === 0">
            {{ enviando() ? 'Enviando…' : 'Enviar solicitud' }}
          </button>
        </mat-dialog-actions>
      </form>
    }
  `,
    styles: [`
    :host {
      display: flex;
      flex-direction: column;
      max-height: 90dvh;
      overflow: hidden;
      background: var(--color-blanco);
      color: var(--color-cafe);
    }

    .cabecera {
      flex-shrink: 0;
      margin: 0;
      padding: 1rem 1.5rem;
      background: var(--color-cafe);
      color: var(--color-blanco);
      font-size: 1.2rem;
      font-weight: 700;
      line-height: 1.4;
    }

    .cabecera::before {
      display: none;
    }

    form {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }

    .contenido {
      min-height: 0;
      padding: 1.25rem 1.5rem;
      overflow-y: auto;
    }

    .resumen-servicio {
      display: grid;
      gap: 0.15rem;
      margin-bottom: 1.25rem;
      padding: 0.85rem 1rem;
      border-left: 4px solid var(--color-mostaza);
      border-radius: 0.4rem;
      background: var(--color-crema);
      color: var(--color-cafe);
      overflow-wrap: anywhere;
    }

    fieldset {
      display: grid;
      gap: 1rem;
      min-width: 0;
      margin: 0;
      padding: 0;
      border: 0;
    }

    label {
      display: grid;
      gap: 0.4rem;
      color: var(--color-cafe);
      font-weight: 600;
    }

    input,
    select,
    textarea {
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      padding: 0.7rem 0.85rem;
      border: 1px solid var(--color-borde);
      border-radius: 0.5rem;
      background: var(--color-blanco);
      color: var(--color-cafe);
      font: inherit;
      font-weight: 400;
    }

    input:focus-visible,
    select:focus-visible,
    textarea:focus-visible {
      outline: 2px solid var(--color-mostaza);
      outline-offset: 2px;
    }

    textarea {
      min-height: 5rem;
      resize: vertical;
    }

    .error {
      margin: 1rem 0 0;
      color: #a12c27;
    }

    .confirmacion {
      margin: 0;
      line-height: 1.6;
    }

    .pie {
      flex-shrink: 0;
      gap: 0.5rem;
      padding: 0.9rem 1.5rem;
      border-top: 1px solid var(--color-borde);
      background: var(--color-crema);
    }

    .boton-principal {
      --mat-button-filled-container-color: var(--color-mostaza);
      --mat-button-filled-label-text-color: var(--color-cafe);
      --mat-button-filled-container-shape: 0.5rem;
      font-weight: 700;
    }

    .boton-cancelar {
      --mat-button-outlined-label-text-color: var(--color-cafe);
      --mat-button-outlined-outline-color: var(--color-borde);
      --mat-button-outlined-container-shape: 0.5rem;
      background: var(--color-blanco);
    }
  `]
})
export class SolicitarServicio implements OnInit {
    servicio = inject<ServicioPublico>(MAT_DIALOG_DATA);

    private ventana = inject(MatDialogRef<SolicitarServicio>);
    private serviciosJson = inject(ServicesJson);
    private solicitudesJson = inject(RequestsJson);
    private formBuilder = inject(FormBuilder);

    usuarios = signal<User[]>([]);
    cargando = signal(true);
    enviando = signal(false);
    enviada = signal(false);
    error = signal('');

    hoy = formatDate(new Date(), 'yyyy-MM-dd', 'en-US');

    formulario = this.formBuilder.nonNullable.group({
        usuarioId: ['', Validators.required],
        descripcion: ['', [Validators.required, Validators.minLength(10)]],
        ubicacion: ['', Validators.required],
        fechaServicio: ['', Validators.required]
    });

    ngOnInit(): void {
        this.serviciosJson.getUsuarios().pipe(
            finalize(() => this.cargando.set(false))
        ).subscribe({
            next: usuarios => {
                const activos = usuarios.filter(
                    usuario => usuario.activo && usuario.id != null
                );

                this.usuarios.set(activos);

                if (activos.length === 0) {
                    this.error.set('No hay usuarios activos para registrar la solicitud.');
                }
            },
            error: () => {
                this.error.set('No se pudieron cargar los usuarios. Revisa JSON Server.');
            }
        });
    }

    enviar(): void {
        if (this.cargando() || this.enviando() || this.enviada()) return;

        const campos = this.formulario.controls;
        campos.descripcion.setValue(campos.descripcion.value.trim());
        campos.ubicacion.setValue(campos.ubicacion.value.trim());

        const datos = this.formulario.getRawValue();
        this.hoy = formatDate(new Date(), 'yyyy-MM-dd', 'en-US');

        if (campos.usuarioId.invalid) {
            this.error.set('Selecciona quién solicita el servicio.');
            return;
        }

        if (campos.descripcion.invalid) {
            this.error.set('Describe el trabajo en al menos 10 caracteres.');
            return;
        }

        if (campos.ubicacion.invalid) {
            this.error.set('Indica la dirección o el sector del trabajo.');
            return;
        }

        if (!datos.fechaServicio || datos.fechaServicio < this.hoy) {
            this.error.set('Elige hoy o una fecha posterior.');
            return;
        }

        const servicioId = this.servicio.id;

        if (servicioId == null) {
            this.error.set('El servicio seleccionado no tiene identificador.');
            return;
        }

        this.error.set('');
        this.enviando.set(true);
        this.ventana.disableClose = true;

        // La disponibilidad puede cambiar mientras el formulario está abierto.
        this.serviciosJson.getCatalogoPublico().pipe(
            switchMap(catalogo => {
                const disponible = catalogo.servicios.some(
                    item => String(item.id) === String(servicioId)
                );

                if (!disponible) {
                    this.error.set('Este servicio ya no está disponible.');
                    return EMPTY;
                }

                return this.solicitudesJson.crearSolicitud({
                    usuarioId: datos.usuarioId,
                    servicioId: String(servicioId),
                    descripcion: datos.descripcion,
                    ubicacion: datos.ubicacion,
                    fechaSolicitud: this.hoy,
                    fechaServicio: datos.fechaServicio,
                    estado: 'Pendiente'
                });
            }),
            finalize(() => {
                this.enviando.set(false);
                this.ventana.disableClose = false;
            })
        ).subscribe({
            next: () => this.enviada.set(true),
            error: () => {
                this.error.set('No se pudo registrar la solicitud. Revisa JSON Server.');
            }
        });
    }
}