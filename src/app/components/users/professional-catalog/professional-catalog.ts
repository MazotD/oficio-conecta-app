
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { User } from '../../../models/User';
import { Oficio } from '../../../models/Oficio';
import { UsersJson } from '../../../services/users-json';

import { Header } from '../../layout/header/header';
import { SearchBar } from '../../shared/search-bar/search-bar';
import { InfoCard } from '../../shared/info-card';

@Component({
  standalone: true,
  imports: [
    Header,
    SearchBar,
    InfoCard,
    FormsModule,
    RouterLink
  ],
  selector: 'app-professional-catalog',
  templateUrl: './professional-catalog.html',
  styleUrl: './professional-catalog.css',
})
export class ProfessionalCatalog {

  private miservicio = inject(UsersJson);

  profesionales = signal<User[]>([]);
  oficios = signal<Oficio[]>([]);

  cargando = signal(false);
  error = signal('');

  // FILTROS DEL CATÁLOGO

  parametro = signal('');
  oficioSeleccionado = signal<number | null>(null);
  soloDisponibles = signal(false);

  // OBTENER PROFESIONALES CON NOMBRE DEL OFICIO

  profesionalesConOficio = computed(() => {

    return this.profesionales().map(user => {

      const oficio = this.oficios().find(
        o => o.id === user.oficioId
      );

      return {
        ...user,
        oficioNombre: oficio?.nombre ?? 'Oficio no encontrado'
      };

    });

  });

  // FILTRAR PROFESIONALES

  profesionalesFiltrados = computed(() => {

    const busqueda = this.parametro().toLowerCase().trim();

    return this.profesionalesConOficio().filter(user => {

      const coincideBusqueda =
        `${user.nombre} ${user.apellido}`
          .toLowerCase().includes(busqueda) ||
        user.oficioNombre.toLowerCase().includes(busqueda) ||
        user.ubicacion.toLowerCase().includes(busqueda);

      const coincideOficio =
        this.oficioSeleccionado() == null ||
        user.oficioId === this.oficioSeleccionado();

      const coincideDisponibilidad =
        !this.soloDisponibles() ||
        user.disponibilidad === true;

      return coincideBusqueda &&
             coincideOficio &&
             coincideDisponibilidad;

    });

  });

  constructor() {}

  ngOnInit(): void {
    this.loadProfessionals();
  }

  // CARGAR PROFESIONALES Y OFICIOS

  loadProfessionals(): void {

    this.cargando.set(true);
    this.error.set('');

    forkJoin([

      this.miservicio.getProfessionals(),
      this.miservicio.getOficios()

    ]).subscribe({

      next: ([profesionales, oficios]) => {

        this.profesionales.set(profesionales);
        this.oficios.set(oficios);

        this.cargando.set(false);

      },

      error: () => {

        this.cargando.set(false);

        this.error.set(
          'No se pudieron cargar los profesionales.'
        );

      }

    });

  }

  // BUSCAR PROFESIONALES

  search(parametro: string): void {
    this.parametro.set(parametro);
  }

}
