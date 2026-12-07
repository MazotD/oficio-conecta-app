
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { User } from '../../../models/User';
import { Oficio } from '../../../models/Oficio';
import { UsersJson } from '../../../services/users-json';
import { UserForm } from '../user-form/user-form';

@Component({
  standalone: true,
  imports: [RouterLink, UserForm],
  selector: 'app-register',
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {

  private miservicio = inject(UsersJson);
  private router = inject(Router);

  oficios = signal<Oficio[]>([]);

  cargando = signal(false);
  guardando = signal(false);
  mensajeError = signal('');

  constructor() {}

  ngOnInit(): void {
    this.loadOficios();
  }

  // CARGAR OFICIOS ACTIVOS

  loadOficios(): void {

    this.cargando.set(true);
    this.mensajeError.set('');

    this.miservicio.getActiveOficios().subscribe({

      next: (data: Oficio[]) => {

        this.oficios.set(data);
        this.cargando.set(false);

      },

      error: () => {

        this.cargando.set(false);

        this.mensajeError.set(
          'No se pudieron cargar los oficios.'
        );

      }

    });

  }

  // REGISTRAR USUARIO

  save(data: User): void {

    if (this.guardando() || this.cargando()) {
      return;
    }

    this.mensajeError.set('');
    this.guardando.set(true);

    // VALIDAR CÉDULA Y CORREO

    forkJoin([

      this.miservicio.existsCedula(data.cedula),

      this.miservicio.existsCorreo(data.correo)

    ]).subscribe({

      next: ([cedulaExiste, correoExiste]) => {

        if (cedulaExiste) {

          this.guardando.set(false);

          this.mensajeError.set(
            'La cédula ya se encuentra registrada.'
          );

          return;

        }

        if (correoExiste) {

          this.guardando.set(false);

          this.mensajeError.set(
            'El correo ya se encuentra registrado.'
          );

          return;

        }

        // CREAR NUEVO USUARIO

        this.miservicio.addUser(data).subscribe({

          next: () => {

            this.guardando.set(false);

            alert('Cuenta registrada exitosamente.');

            this.router.navigate(['/login']);

          },

          error: () => {

            this.guardando.set(false);

            this.mensajeError.set(
              'No se pudo registrar el usuario.'
            );

          }

        });

      },

      error: () => {

        this.guardando.set(false);

        this.mensajeError.set(
          'No se pudieron verificar los datos.'
        );

      }

    });

  }

}
