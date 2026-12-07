
import {
  ChangeDetectorRef,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  ViewChild
} from '@angular/core';

import { Router } from '@angular/router';
import { forkJoin, Subscription } from 'rxjs';

import { User } from '../../../models/User';
import { Oficio } from '../../../models/Oficio';
import { UsersJson } from '../../../services/users-json';
import { UserForm } from '../user-form/user-form';
import { SearchBar } from '../../shared/search-bar/search-bar';

declare const bootstrap: any;

@Component({
  standalone: true,
  imports: [UserForm, SearchBar],
  selector: 'app-crud-users',
  styleUrl: './crud-users.css',
  templateUrl: './crud-users.html',
})
export class CrudUsers {

  users = signal<User[]>([]);
  oficios = signal<Oficio[]>([]);

  // RELACIONAR USUARIOS CON OFICIOS

  usersWithOficio = computed(() => {

    return this.users().map(user => {

      const oficio = this.oficios().find(
        o => o.id === user.oficioId
      );

      console.log({
        usuario: user.nombre,
        oficioId: user.oficioId,
        tipoId: typeof user.oficioId,
        oficioEncontrado: oficio
      });

      return {
        ...user,
        oficioNombre: user.oficioId == null
          ? 'Sin oficio'
          : oficio?.nombre ?? 'Oficio no encontrado'
      };

    });

  });

  // INYECCIÓN DE SERVICIOS

  private miservicio = inject(UsersJson);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  // VARIABLES DEL MODAL Y FORMULARIO

  editingId: number | null = null;
  selectedUser: User | null = null;
  modalRef: any;

  guardando = signal(false);
  cargando = signal(false);

  // CONTROL DE BÚSQUEDA

  private parametro = '';
  private consulta?: Subscription;

  constructor() {}

  ngOnInit(): void {

    this.cargando.set(true);

    forkJoin([
      this.miservicio.getUsers(),
      this.miservicio.getOficios()
    ]).subscribe({

      next: ([usuarios, oficios]) => {

        console.log('Usuarios recibidos:', usuarios);
        console.log('Oficios recibidos:', oficios);

        this.users.set(usuarios);
        this.oficios.set(oficios);

        this.cargando.set(false);

      },

      error: (error) => {

        console.error('Error al cargar los datos:', error);

        this.cargando.set(false);

        alert('Error al cargar usuarios y oficios');

      }

    });

  }

  // REFERENCIA AL MODAL

  @ViewChild('userModalRef')
  modalElement!: ElementRef;

  // REFERENCIA AL COMPONENTE FORMULARIO

  @ViewChild(UserForm)
  userForm!: UserForm;

  ngAfterViewInit(): void {

    this.modalRef = new bootstrap.Modal(
      this.modalElement.nativeElement,
      {
        backdrop: 'static',
        keyboard: false
      }
    );

  }

  // CARGAR USUARIOS

  loadUsers(): void {

    // Cancelar la consulta anterior
    this.consulta?.unsubscribe();

    this.cargando.set(true);

    const peticion = this.parametro === ''
      ? this.miservicio.getUsers()
      : this.miservicio.searchUsers(this.parametro);

    this.consulta = peticion.subscribe({

      next: (data: User[]) => {

        this.users.set(data);
        this.cargando.set(false);

      },

      error: () => {

        this.cargando.set(false);
        alert('Error al cargar los usuarios');

      }

    });

  }

  // BUSCAR USUARIOS EN TIEMPO REAL
  // RECIBIR TEXTO DEL COMPONENTE SEARCH-BAR

  search(parametro: string): void {

    this.parametro = parametro;

    this.loadUsers();

  }

  // ELIMINAR USUARIO

  delete(user: User): void {

    if (user.id == null) {
      return;
    }

    const confirmado = confirm(
      `¿Está seguro de eliminar al usuario ${user.nombre} ${user.apellido}?`
    );

    if (confirmado) {

      this.miservicio.deleteUser(user.id).subscribe({

        next: () => {

          this.loadUsers();

          alert('Usuario eliminado exitosamente');

        },

        error: () => {
          alert('Error al eliminar el usuario');
        }

      });

    }

  }

  // VISUALIZAR DETALLE DEL USUARIO

  view(id: number | undefined): void {

    if (id != null) {

      this.router.navigate([
        '/administracion/usuarios',
        id
      ]);

    }

  }

  // ABRIR FORMULARIO DE NUEVO USUARIO

  openNew(): void {

    this.editingId = null;
    this.selectedUser = null;

    // Actualizar los inputs del formulario hijo
    this.cdr.detectChanges();

    // Reiniciar formulario
    this.userForm.resetForm();

    // Abrir modal
    this.modalRef.show();

  }

  // ABRIR FORMULARIO PARA EDITAR USUARIO

  openEdit(user: User): void {

    if (user.id == null) {
      return;
    }

    this.editingId = user.id;
    this.selectedUser = { ...user };

    // Actualizar los inputs del formulario hijo
    this.cdr.detectChanges();

    // Cargar los datos del usuario
    this.userForm.resetForm();

    // Abrir modal
    this.modalRef.show();

  }

  // CERRAR MODAL

  closeModal(): void {

    if (!this.guardando()) {
      this.modalRef.hide();
    }

  }

  // GUARDAR USUARIO NUEVO O EDITADO

  save(data: User): void {

    if (this.guardando()) {
      return;
    }

    this.guardando.set(true);

    const id = this.editingId ?? undefined;

    // VERIFICAR CÉDULA Y CORREO DUPLICADOS

    forkJoin([

      this.miservicio.existsCedula(data.cedula, id),

      this.miservicio.existsCorreo(data.correo, id)

    ]).subscribe({

      next: ([cedulaExiste, correoExiste]) => {

        if (cedulaExiste) {

          this.guardando.set(false);

          alert('La cédula ya se encuentra registrada');

          return;

        }

        if (correoExiste) {

          this.guardando.set(false);

          alert('El correo ya se encuentra registrado');

          return;

        }

        if (id != null) {

          // ACTUALIZAR USUARIO

          const dataConId: User = {
            ...data,
            id: id
          };

          this.miservicio.updateUser(dataConId).subscribe({

            next: () => {

              this.guardando.set(false);
              this.modalRef.hide();
              this.loadUsers();

              alert('Usuario actualizado exitosamente');

            },

            error: () => {

              this.guardando.set(false);

              alert('Error al actualizar el usuario');

            }

          });

        } else {

          // CREAR USUARIO

          this.miservicio.addUser(data).subscribe({

            next: () => {

              this.guardando.set(false);
              this.modalRef.hide();
              this.loadUsers();

              alert('Usuario creado exitosamente');

            },

            error: () => {

              this.guardando.set(false);

              alert('Error al crear el usuario');

            }

          });

        }

      },

      error: () => {

        this.guardando.set(false);

        alert('Error al verificar los datos del usuario');

      }

    });

  }

  // LIBERAR RECURSOS

  ngOnDestroy(): void {

    this.consulta?.unsubscribe();

    this.modalRef?.dispose();

  }

}
