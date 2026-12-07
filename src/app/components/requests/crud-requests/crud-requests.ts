
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { SolicitudServicio } from '../../../models/Request';
import { User } from '../../../models/User';
import { Servicio } from '../../../models/service';

import { RequestsJson } from '../../../services/requests-json';
import { ServicesJson } from '../../../services/services-json';
import { SearchBar } from '../../shared/search-bar/search-bar';

@Component({
  selector: 'app-crud-requests',
  standalone: true,
  imports: [FormsModule, SearchBar],
  templateUrl: './crud-requests.html',
  styleUrl: './crud-requests.css'
})
export class CrudRequests implements OnInit {

  private solicitudesJson = inject(RequestsJson);
  private serviciosJson = inject(ServicesJson);

  solicitudes = signal<SolicitudServicio[]>([]);
  usuarios = signal<User[]>([]);
  servicios = signal<Servicio[]>([]);

  busqueda = signal('');
  mensaje = signal('');
  estadoCarga = signal('Cargando solicitudes...');

  mostrarFormulario = false;
  editandoId: string | null = null;

  formulario: SolicitudServicio = {
    usuarioId: '',
    servicioId: '',
    descripcion: '',
    ubicacion: '',
    fechaSolicitud: '',
    fechaServicio: '',
    estado: 'Pendiente'
  };


  // USUARIOS ACTIVOS

  usuariosActivos = computed(() =>
    this.usuarios().filter(usuario =>
      usuario.activo && usuario.id != null
    )
  );


  // SERVICIOS DISPONIBLES

  serviciosDisponibles = computed(() =>
    this.servicios().filter(servicio =>
      servicio.disponible && servicio.id != null
    )
  );


  // RELACIONAR SOLICITUDES CON USUARIOS Y SERVICIOS

  solicitudesConDatos = computed(() => {

    return this.solicitudes().map(solicitud => {

      const cliente = this.usuarios().find(usuario =>
        String(usuario.id) === String(solicitud.usuarioId)
      );

      const servicio = this.servicios().find(item =>
        String(item.id) === String(solicitud.servicioId)
      );

      const profesional = this.usuarios().find(usuario =>
        String(usuario.id) === String(servicio?.usuarioId)
      );

      return {
        ...solicitud,

        nombreCliente: cliente
          ? cliente.nombre + ' ' + cliente.apellido
          : 'Usuario no encontrado',

        nombreServicio: servicio
          ? servicio.nombre
          : 'Servicio no encontrado',

        nombreProfesional: profesional
          ? profesional.nombre + ' ' + profesional.apellido
          : 'Profesional no encontrado'
      };

    });

  });


  // FILTRAR SOLICITUDES

  solicitudesFiltradas = computed(() => {

    const texto = this.busqueda().trim().toLowerCase();

    return this.solicitudesConDatos().filter(solicitud =>
      solicitud.nombreCliente.toLowerCase().includes(texto) ||
      solicitud.nombreServicio.toLowerCase().includes(texto) ||
      solicitud.nombreProfesional.toLowerCase().includes(texto) ||
      solicitud.estado.toLowerCase().includes(texto)
    );

  });


  // CARGAR DATOS

  ngOnInit(): void {

    forkJoin({
      solicitudes: this.solicitudesJson.getSolicitudes(),
      usuarios: this.serviciosJson.getUsuarios(),
      servicios: this.serviciosJson.getServicios()
    }).subscribe({

      next: datos => {

        this.solicitudes.set(datos.solicitudes);
        this.usuarios.set(datos.usuarios);
        this.servicios.set(datos.servicios);

        this.estadoCarga.set('');

      },

      error: () => {

        this.estadoCarga.set(
          'No se pudieron cargar los datos. Revisa JSON Server.'
        );

      }

    });

  }


  // BUSCADOR REUTILIZABLE

  search(parametro: string): void {

    this.busqueda.set(parametro);

  }


  // ABRIR FORMULARIO

  abrirFormulario(): void {

    this.limpiarFormulario();
    this.mostrarFormulario = true;

  }


  // EDITAR SOLICITUD

  editarSolicitud(solicitud: SolicitudServicio): void {

    if (solicitud.id == null) {
      this.mensaje.set('La solicitud no tiene un ID válido.');
      return;
    }

    this.editandoId = String(solicitud.id);

    this.formulario = {
      ...solicitud
    };

    this.mostrarFormulario = true;
    this.mensaje.set('');

  }


  // GUARDAR SOLICITUD

  guardarSolicitud(): void {

    if (
      this.formulario.usuarioId === '' ||
      this.formulario.servicioId === '' ||
      this.formulario.descripcion.trim() === '' ||
      this.formulario.ubicacion.trim() === '' ||
      this.formulario.fechaServicio === ''
    ) {

      this.mensaje.set('Completa todos los campos obligatorios.');
      return;

    }

    const datos: SolicitudServicio = {
      ...this.formulario,

      descripcion: this.formulario.descripcion.trim(),

      ubicacion: this.formulario.ubicacion.trim(),

      fechaSolicitud: this.formulario.fechaSolicitud ||
        new Date().toISOString().substring(0, 10)
    };


    // ACTUALIZAR SOLICITUD

    if (this.editandoId !== null) {

      this.solicitudesJson.actualizarSolicitud(
        this.editandoId,
        datos
      ).subscribe({

        next: solicitud => {

          this.solicitudes.update(lista =>
            lista.map(item =>
              String(item.id) === this.editandoId
                ? solicitud
                : item
            )
          );

          this.mensaje.set('Solicitud actualizada correctamente.');
          this.limpiarFormulario();

        },

        error: () => {

          this.mensaje.set('No se pudo actualizar la solicitud.');

        }

      });

    } else {

      // CREAR SOLICITUD

      this.solicitudesJson.crearSolicitud(datos).subscribe({

        next: solicitud => {

          this.solicitudes.update(lista => [
            ...lista,
            solicitud
          ]);

          this.mensaje.set('Solicitud registrada correctamente.');
          this.limpiarFormulario();

        },

        error: () => {

          this.mensaje.set('No se pudo registrar la solicitud.');

        }

      });

    }

  }


  // ELIMINAR SOLICITUD

  eliminarSolicitud(solicitud: SolicitudServicio): void {

    if (solicitud.id == null) return;

    const id = String(solicitud.id);

    const confirmar = window.confirm(
      '¿Estás seguro de eliminar esta solicitud?'
    );

    if (!confirmar) return;

    this.solicitudesJson.eliminarSolicitud(id).subscribe({

      next: () => {

        this.solicitudes.update(lista =>
          lista.filter(item => String(item.id) !== id)
        );

        this.mensaje.set('Solicitud eliminada correctamente.');

      },

      error: () => {

        this.mensaje.set('No se pudo eliminar la solicitud.');

      }

    });

  }


  // CAMBIAR ESTADO DE LA SOLICITUD

  cambiarEstado(solicitud: SolicitudServicio, estado: string): void {

    if (solicitud.id == null) return;

    const actualizado: SolicitudServicio = {
      ...solicitud,
      estado: estado
    };

    this.solicitudesJson.actualizarSolicitud(
      String(solicitud.id),
      actualizado
    ).subscribe({

      next: respuesta => {

        this.solicitudes.update(lista =>
          lista.map(item =>
            String(item.id) === String(respuesta.id)
              ? respuesta
              : item
          )
        );

        this.mensaje.set('Estado de solicitud actualizado.');

      },

      error: () => {

        this.mensaje.set('No se pudo cambiar el estado.');

      }

    });

  }


  // LIMPIAR FORMULARIO

  limpiarFormulario(): void {

    this.formulario = {
      usuarioId: '',
      servicioId: '',
      descripcion: '',
      ubicacion: '',
      fechaSolicitud: '',
      fechaServicio: '',
      estado: 'Pendiente'
    };

    this.editandoId = null;
    this.mostrarFormulario = false;

  }

}
