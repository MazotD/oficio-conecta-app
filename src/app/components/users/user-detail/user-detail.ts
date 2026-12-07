
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';

import { User } from '../../../models/User';
import { Oficio } from '../../../models/Oficio';
import { UsersJson } from '../../../services/users-json';

import { UserForm } from '../user-form/user-form';
import { Header } from '../../layout/header/header';

@Component({
  standalone: true,
  imports: [RouterLink, DatePipe, UserForm, Header],
  selector: 'app-user-detail',
  styleUrl: './user-detail.css',
  templateUrl: './user-detail.html',
})
export class UserDetail {

  // DATOS DEL USUARIO

  user = signal<User | null>(null);
  oficios = signal<Oficio[]>([]);

  // ESTADOS DEL COMPONENTE

  cargando = signal(false);
  guardando = signal(false);
  editando = signal(false);
  error = signal('');

  // MODOS DE FUNCIONAMIENTO

  modo: 'detalle' | 'perfil' | 'profesional' = 'detalle';

  // INYECCIÓN DE SERVICIOS

  private miservicio = inject(UsersJson);
  private route = inject(ActivatedRoute);
  private router = inject(Router);


  // DETERMINAR SI ES EL PERFIL PERSONAL

  get esPerfil(): boolean {
    return this.modo === 'perfil';
  }


  // DETERMINAR SI ES UNA CONSULTA PROFESIONAL PÚBLICA

  get esProfesionalPublico(): boolean {
    return this.modo === 'profesional';
  }


  // DETERMINAR SI ESTAMOS EN ADMINISTRACIÓN

  get esAdministracion(): boolean {
    return this.modo === 'detalle';
  }


  // DETERMINAR SI ESTAMOS EN LA PARTE PÚBLICA

  get esVistaPublica(): boolean {
    return this.esPerfil || this.esProfesionalPublico;
  }


  // DETERMINAR SI EL USUARIO TIENE UN OFICIO

  esProfesional = computed(() =>
    this.user()?.oficioId != null
  );


  // OBTENER NOMBRE DEL OFICIO

  oficioNombre = computed(() => {

    const oficioId = this.user()?.oficioId;

    if (oficioId == null) {
      return 'Sin oficio';
    }

    const oficio = this.oficios().find(
      o => o.id === oficioId
    );

    return oficio?.nombre ?? 'Oficio no encontrado';

  });


  constructor() {}


  ngOnInit(): void {

    // OBTENER MODO DESDE LA RUTA

    const modo = this.route.snapshot.data['modo'];

    if (modo === 'perfil' || modo === 'profesional') {

      this.modo = modo;

    } else {

      this.modo = 'detalle';

    }


    // OBTENER IDENTIFICADOR DEL USUARIO

    const parametro = this.esPerfil
      ? sessionStorage.getItem('usuarioId')
      : this.route.snapshot.paramMap.get('id');

    const id = Number(parametro);


    // VALIDAR IDENTIFICADOR

    if (parametro == null || !Number.isInteger(id) || id <= 0) {

      if (this.esPerfil) {

        this.router.navigate(['/login']);

      } else {

        this.error.set(
          'El identificador del usuario no es válido.'
        );

      }

      return;

    }

    this.loadUser(id);

  }


  // CARGAR USUARIO Y OFICIOS

  loadUser(id: number): void {

    this.cargando.set(true);
    this.error.set('');
    this.user.set(null);

    forkJoin([

      this.miservicio.getUserById(id),

      this.miservicio.getOficios()

    ]).subscribe({

      next: ([usuario, oficios]) => {

        this.cargando.set(false);


        // VALIDAR CUENTA DEL PERFIL PERSONAL

        if (this.esPerfil && !usuario.activo) {

          sessionStorage.removeItem('usuarioId');

          alert('La cuenta se encuentra inactiva.');

          this.router.navigate(['/login']);

          return;

        }


        // VALIDAR PROFESIONAL PÚBLICO

        if (this.esProfesionalPublico &&
            (!usuario.activo || usuario.oficioId == null)) {

          this.error.set(
            'El perfil profesional no se encuentra disponible.'
          );

          return;

        }


        // ALMACENAR INFORMACIÓN

        this.user.set(usuario);
        this.oficios.set(oficios);

      },

      error: (error) => {

        this.cargando.set(false);

        this.error.set(
          error.status === 404
            ? 'El usuario no fue encontrado.'
            : 'No se pudo cargar la información del usuario.'
        );

      }

    });

  }


  // ABRIR FORMULARIO DE EDICIÓN

  openEdit(): void {

    if (this.esPerfil && this.user() != null) {

      this.editando.set(true);

    }

  }


  // CANCELAR EDICIÓN

  cancelEdit(): void {

    if (!this.guardando()) {

      this.editando.set(false);

    }

  }


  // GUARDAR CAMBIOS DEL PERFIL PERSONAL

  save(data: User): void {

    const usuarioActual = this.user();

    if (!this.esPerfil ||
        !this.editando() ||
        this.guardando() ||
        usuarioActual?.id == null) {

      return;

    }

    const id = usuarioActual.id;


    // EVITAR ELIMINAR UN OFICIO EXISTENTE

    if (usuarioActual.oficioId != null && data.oficioId == null) {

      alert(
        'Por ahora no puedes eliminar tu oficio. ' +
        'Puedes cambiar tu disponibilidad.'
      );

      return;

    }

    this.guardando.set(true);


    // VALIDAR CÉDULA Y CORREO DUPLICADOS

    forkJoin([

      this.miservicio.existsCedula(data.cedula, id),

      this.miservicio.existsCorreo(data.correo, id)

    ]).subscribe({

      next: ([cedulaExiste, correoExiste]) => {

        if (cedulaExiste) {

          this.guardando.set(false);

          alert('La cédula ya se encuentra registrada.');

          return;

        }

        if (correoExiste) {

          this.guardando.set(false);

          alert('El correo ya se encuentra registrado.');

          return;

        }


        // CONSERVAR DATOS DE LA CUENTA

        const usuarioActualizado: User = {

          ...data,

          id: id,

          activo: usuarioActual.activo,

          fechaRegistro: usuarioActual.fechaRegistro

        };


        // ACTUALIZAR USUARIO

        this.miservicio.updateUser(usuarioActualizado).subscribe({

          next: (usuario: User) => {

            this.user.set(usuario);

            this.guardando.set(false);

            this.editando.set(false);

            alert('Perfil actualizado exitosamente.');

          },

          error: () => {

            this.guardando.set(false);

            alert('Error al actualizar el perfil.');

          }

        });

      },

      error: () => {

        this.guardando.set(false);

        alert('Error al verificar los datos del usuario.');

      }

    });

  }

}
