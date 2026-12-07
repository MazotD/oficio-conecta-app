import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { forkJoin } from 'rxjs';

import { User } from '../../../models/User';
import { ServiceForm } from '../service-form/service-form';
import { Servicio } from '../../../models/service';
import { ServicesJson } from '../../../services/services-json';
import { SearchBar } from '../../shared/search-bar/search-bar';

@Component({
  selector: 'app-crud-services',
  imports: [MatButtonModule, MatDialogModule, SearchBar],
  templateUrl: './crud-services.html',
  styleUrl: './crud-services.css',
})
export class CrudServices implements OnInit {
  private serviciosJson = inject(ServicesJson);
  private dialogo = inject(MatDialog);

  servicios = signal<Servicio[]>([]);
  usuarios = signal<User[]>([]);
  busqueda = signal('');
  mensaje = signal('');
  estadoCarga = signal('Cargando servicios…');
  eliminandoId = signal<number | null>(null);

  serviciosConProfesional = computed(() => {
    const usuarios = this.usuarios();

    return this.servicios().map(servicio => {
      const profesional = usuarios.find(usuario => String(usuario.id) === String(servicio.usuarioId));

      return {
        ...servicio,
        nombreProfesional: profesional
          ? `${profesional.nombre} ${profesional.apellido}`
          : 'Profesional sin identificar'
      };
    });
  });

  serviciosFiltrados = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();

    return this.serviciosConProfesional().filter(servicio =>
      servicio.nombre.toLowerCase().includes(texto) ||
      servicio.nombreProfesional.toLowerCase().includes(texto)
    );
  });

  ngOnInit(): void {
    forkJoin({
      servicios: this.serviciosJson.getServicios(),
      usuarios: this.serviciosJson.getUsuarios()
    }).subscribe({
      next: datos => {
        this.servicios.set(datos.servicios);
        this.usuarios.set(datos.usuarios);
        this.estadoCarga.set('');
      },
      error: () => {
        this.estadoCarga.set(
          'No se pudieron cargar los datos. Revisa que JSON Server este funcionando.'
        );
      }
    });
  }

  abrirFormulario(servicio?: Servicio): void {
    if (servicio && servicio.id == null) {
      this.mensaje.set('Este servicio no tiene un ID para editarlo.');
      return;
    }

    const profesionales = this.usuarios().filter(usuario => (usuario.activo && usuario.oficioId != null) || (servicio != null && String(usuario.id)
      === String(servicio.usuarioId)));

    const ventana = this.dialogo.open(ServiceForm, {
      width: '960px',
      maxWidth: '95vw',
      maxHeight: '90dvh',
      ariaLabel: servicio ? 'Editar servicio' : 'Nuevo servicio',
      data: { profesionales, servicio }
    });

    ventana.afterClosed().subscribe((guardado: Servicio | undefined) => {
      if (!guardado) return;

      if (servicio) {
        this.servicios.update(lista =>
          lista.map(item => item.id === servicio.id ? guardado : item)
        );
        this.mensaje.set('Servicio actualizado.');
      } else {
        this.servicios.update(lista => [...lista, guardado]);
        this.mensaje.set('Servicio registrado.');
      }
    });
  }

  eliminarServicio(servicio: Servicio): void {
    const id = servicio.id;

    if (id == null || this.eliminandoId() !== null) return;

    const confirmado = window.confirm(`¿Eliminar el servicio "${servicio.nombre}"?`);
    if (!confirmado) return;

    this.eliminandoId.set(id);
    this.mensaje.set('');

    this.serviciosJson.eliminarServicio(id).subscribe({
      next: () => {
        this.servicios.update(lista => lista.filter(item => item.id !== id));
        this.eliminandoId.set(null);
        this.mensaje.set('Servicio eliminado.');
      },
      error: () => {
        this.eliminandoId.set(null);
        this.mensaje.set('No se pudo eliminar el servicio.');
      }
    });
  }

  search(parametro: string): void {
    this.busqueda.set(parametro);
  }

}