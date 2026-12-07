import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { buscarResena, DatosResenas, filasResenas, ReviewsJson } from '../../../services/reviews-json';
import { Header } from '../../layout/header/header';
import { InfoCard } from '../../shared/info-card';
import { SearchBar } from '../../shared/search-bar/search-bar';

@Component({
  selector: 'app-review-catalog',
  standalone: true,
  imports: [Header, InfoCard, SearchBar, DecimalPipe],
  templateUrl: './review-catalog.html',
  styleUrl: './review-catalog.css'
})
export class ReviewCatalog implements OnInit {
  private readonly api = inject(ReviewsJson);
  private readonly destroyRef = inject(DestroyRef);
  readonly datos = signal<DatosResenas>({ solicitudes: [], resenas: [] });
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly busqueda = signal('');
  readonly calificacion = signal('');
  readonly recomendacion = signal('');
  readonly escala = [5, 4, 3, 2, 1];
  readonly opiniones = computed(() => filasResenas(this.datos()).filter(fila => !fila.problema));
  readonly total = computed(() => this.opiniones().length);
  readonly promedio = computed(() => this.total()
    ? this.opiniones().reduce((suma, fila) => suma + fila.resena.calificacion, 0) / this.total() : 0);
  readonly distribucion = computed(() => this.escala.map(nota => {
    const cantidad = this.opiniones().filter(fila => fila.resena.calificacion === nota).length;
    return { nota, cantidad, porcentaje: this.total() ? cantidad * 100 / this.total() : 0 };
  }));
  readonly visibles = computed(() => this.opiniones().filter(fila =>
    (!this.calificacion() || fila.resena.calificacion === Number(this.calificacion())) &&
    (!this.recomendacion() || fila.resena.recomienda === (this.recomendacion() === 'si')) &&
    buscarResena(fila, this.busqueda())));

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.error.set('');
    this.cargando.set(true);
    this.api.cargarDatos().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.cargando.set(false))).subscribe({
      next: datos => this.datos.set(datos),
      error: () => this.error.set('No se pudieron cargar las opiniones. Revisa la conexión e inténtalo de nuevo.')
    });
  }
}
