
import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { UsersJson } from '../../../services/users-json';
import { User } from '../../../models/User';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule
  ],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {

  // INYECCIÓN DE SERVICIOS

  private miservicio = inject(UsersJson);
  private router = inject(Router);

  // FORMULARIO REACTIVO

  formBuilder = inject(FormBuilder);
  formLogin!: FormGroup;

  // ESTADOS DEL COMPONENTE

  ocultarContrasena = true;
  mensajeError = '';
  cargando = false;

  constructor() {}

  ngOnInit(): void {
    this.initForm();
  }

  // INICIALIZAR FORMULARIO

  initForm(): void {

    this.formLogin = this.formBuilder.group({

      cedula: ['', [
        Validators.required,
        Validators.pattern(/^[0-9]{10}$/)
      ]],

      contrasena: ['', [
        Validators.required
      ]]

    });

  }

  // MOSTRAR U OCULTAR CONTRASEÑA

  alternarContrasena(): void {

    this.ocultarContrasena = !this.ocultarContrasena;

  }

  // INICIAR SESIÓN

  login(): void {

    if (this.cargando) {
      return;
    }

    this.mensajeError = '';

    // VALIDAR FORMULARIO

    if (this.formLogin.invalid) {

      this.formLogin.markAllAsTouched();
      return;

    }

    const data = this.formLogin.value;

    this.cargando = true;

    // VERIFICAR CREDENCIALES

    this.miservicio.verifyUser(
      data.cedula,
      data.contrasena
    ).subscribe({

      next: (usuario: User | undefined) => {

        this.cargando = false;

        // VALIDAR EXISTENCIA DEL USUARIO

        if (!usuario) {

          this.mensajeError =
            'La cédula o la contraseña son incorrectas.';

          return;

        }

        // VALIDAR ESTADO DE LA CUENTA

        if (!usuario.activo) {

          this.mensajeError =
            'Su cuenta se encuentra inactiva.';

          return;

        }

        // VALIDAR IDENTIFICADOR

        if (usuario.id == null) {

          this.mensajeError =
            'No se pudo identificar al usuario.';

          return;

        }

        // ALMACENAR ID DEL USUARIO

        sessionStorage.setItem(
          'usuarioId',
          String(usuario.id)
        );

        // REDIRIGIR AL INICIO

        alert('Bienvenido, ' + usuario.nombre);

        this.router.navigate(['/inicio']);

      },

      error: () => {

        this.cargando = false;

        this.mensajeError =
          'No se pudo conectar con el servidor.';

      }

    });

  }

}
