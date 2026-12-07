
import { Component, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    MatButtonModule,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {

  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  menuAbierto = false;

  sesionIniciada = signal(false);

  ngOnInit(): void {

    if (isPlatformBrowser(this.platformId)) {

      this.sesionIniciada.set(
        sessionStorage.getItem('usuarioId') != null
      );

    }

  }

  // ABRIR O CERRAR MENÚ MÓVIL

  alternarMenu(): void {
    this.menuAbierto = !this.menuAbierto;
  }

  // CERRAR MENÚ MÓVIL

  cerrarMenu(): void {
    this.menuAbierto = false;
  }

  // CERRAR SESIÓN

  cerrarSesion(): void {

    sessionStorage.removeItem('usuarioId');

    this.sesionIniciada.set(false);

    this.cerrarMenu();

    this.router.navigate(['/inicio']);

  }

}
