import { Component, computed, inject, OnInit, signal } from '@angular/core';

import { Oficio } from '../../../models/Oficio';
import { Header } from '../../layout/header/header';
import { ServicesJson } from '../../../services/services-json';
import { ServicioPublico } from '../../../models/service';
import { ServiceCard } from '../service-card';
import { SearchBar } from '../../shared/search-bar/search-bar';

@Component({
  selector: 'app-service-catalog',
  standalone: true,
  imports: [
    Header,
    ServiceCard,
    SearchBar
],
  templateUrl: './service-catalog.html',
  styleUrl: './service-catalog.css',
})
export class ServiceCatalog implements OnInit {

  private serviciosJson = inject(ServicesJson);

  servicios = signal<ServicioPublico[]>([]);
  oficios = signal<Oficio[]>([]);

  // FILTROS

  busqueda = signal('');
  oficioElegido = signal('');
  ubicacion = signal('');

  // ESTADOS DEL COMPONENTE

  cargando = signal(true);
  error = signal('');

  // FILTRAR SERVICIOS

  resultados = computed(() => {

    const texto = this.normalizar(this.busqueda());
    const zona = this.normalizar(this.ubicacion());
    const oficio = this.oficioElegido();

    return this.servicios().filter(servicio => {

      const nombres = this.normalizar(
        `${servicio.nombre} ${servicio.profesional}`
      );

      const lugares = this.normalizar(
        `${servicio.ubicacion} ${servicio.sectores.join(' ')}`
      );

      return nombres.includes(texto)
        && lugares.includes(zona)
        && (!oficio || servicio.oficio === oficio);

    });

  });

  // CARGAR CATÁLOGO

  ngOnInit(): void {

    this.serviciosJson.getCatalogoPublico().subscribe({

      next: datos => {

        this.servicios.set(datos.servicios);
        this.oficios.set(datos.oficios);
        this.cargando.set(false);

      },

      error: () => {

        this.error.set(
          'No se pudo cargar el catálogo. Inténtalo de nuevo más tarde.'
        );

        this.cargando.set(false);

      }

    });

  }

  search(parametro: string): void {
    this.busqueda.set(parametro);
  }


  searchLocation(parametro: string): void {
    this.ubicacion.set(parametro);
  }

  private normalizar(texto: string): string {

    return texto
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  }

}
