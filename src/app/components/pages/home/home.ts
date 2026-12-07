import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { ServicioPublico } from '../../../models/service';
import { ServicesJson } from '../../../services/services-json';
import { Header } from '../../layout/header/header';
import { ServiceCard } from '../../services/service-card';

@Component({
  imports: [Header, MatButtonModule, RouterLink, ServiceCard],
  selector: 'app-home',  
  standalone: true,
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home implements OnInit {
  private serviciosJson = inject(ServicesJson);

  destacados = signal<ServicioPublico[]>([]);
  estadoDestacados = signal('Cargando servicios…');

  ngOnInit(): void {
    this.serviciosJson.getCatalogoPublico().subscribe({
      next: datos => {
        this.destacados.set(datos.servicios.slice(0, 3));
        this.estadoDestacados.set(
          datos.servicios.length ? '' : 'Todavía no hay servicios disponibles.'
        );
      },
      error: () => {
        this.estadoDestacados.set('No se pudieron cargar los servicios destacados.');
      }
    });
  }
}
