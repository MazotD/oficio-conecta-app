import { formatDate } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {FormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { User } from '../../../models/User';
import { ServicesJson } from '../../../services/services-json';
import { Servicio } from '../../../models/service';

@Component({
  selector: 'app-service-form',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule,
    MatButtonModule],

  templateUrl: './service-form.html',
  styleUrl: './service-form.css',
})
export class ServiceForm {
  private formBuilder = inject(FormBuilder);
  private serviciosJson = inject(ServicesJson);
  private ventana = inject<MatDialogRef<ServiceForm, Servicio>>(MatDialogRef);

  datos = inject<{ profesionales: User[]; servicio?: Servicio }>(MAT_DIALOG_DATA);
  original = this.datos.servicio;

  guardando = signal(false);
  mensajeError = signal('');

  private validarProfesional: ValidatorFn = control => {
    if (control.value == null) return null;

    const existe = this.datos.profesionales.some(
      profesional => profesional.id === control.value
    );

    return existe ? null : { profesionalInvalido: true };
  };

  formulario = this.formBuilder.nonNullable.group({
    usuarioId: this.formBuilder.control<number | null>(
      this.datos.profesionales.find( profesional => String(profesional.id) 
      === String(this.original?.usuarioId))?.id ?? null,
    ),
    nombre: [
      this.original?.nombre ?? '',
      [Validators.required, Validators.pattern(/\S/)]
    ],
    descripcion: [
      this.original?.descripcion ?? '',
      [Validators.required, Validators.pattern(/\S/)]
    ],
    precio: this.formBuilder.control<number | null>(
      this.original?.precio ?? null,
      [
        Validators.required,
        Validators.min(0),
        Validators.pattern(/^\d+(?:\.\d{1,2})?$/)
      ]
    ),
    disponible: [this.original?.disponible ?? true]
  });

  guardar(): void {
    if (this.guardando()) return;

    this.mensajeError.set('');

    const campos = this.formulario.controls;
    campos.nombre.setValue(campos.nombre.value.trim());
    campos.descripcion.setValue(campos.descripcion.value.trim());

    const datos = this.formulario.getRawValue();

    if (this.formulario.invalid || datos.usuarioId === null || datos.precio === null) {
      this.formulario.markAllAsTouched();
      return;
    }

    const servicio: Servicio = {
      usuarioId: datos.usuarioId,
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      precio: datos.precio,
      disponible: datos.disponible,
      fechaRegistro: this.original?.fechaRegistro
        ?? formatDate(new Date(), 'yyyy-MM-dd', 'en-US')
    };

    const id = this.original?.id;

    if (this.original && id == null) {
      this.mensajeError.set('No se pudo editar porque el servicio no tiene un ID.');
      return;
    }

    const peticion = id != null
      ? this.serviciosJson.actualizarServicio(id, servicio)
      : this.serviciosJson.crearServicio(servicio);

    this.guardando.set(true);
    this.ventana.disableClose = true;

    peticion.subscribe({
      next: guardado => this.ventana.close(guardado),
      error: () => {
        this.guardando.set(false);
        this.ventana.disableClose = false;
        this.mensajeError.set(
          'No se pudo guardar el servicio. Revisa que JSON Server esté funcionando.'
        );
      }
    });
  }
}