import { formatDate } from '@angular/common';
import { Component, DestroyRef, ElementRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EMPTY, finalize, switchMap } from 'rxjs';
import { Resena } from '../../../models/Review';
import { buscarResena, DatosResenas, filasResenas, mismoId, ReviewsJson } from '../../../services/reviews-json';
import { SearchBar } from '../../shared/search-bar/search-bar';

interface ModalResena {
  show(): void;
  hide(): void;
  dispose(): void;
}

declare const bootstrap: {
  Modal: new (elemento: HTMLElement, opciones: { backdrop: 'static'; keyboard: boolean }) => ModalResena;
};

@Component({
  selector: 'app-crud-reviews',
  standalone: true,
  imports: [ReactiveFormsModule, SearchBar],
  templateUrl: './crud-reviews.html',
  styleUrl: './crud-reviews.css'
})
export class CrudReviews implements OnInit, OnDestroy {
  private readonly api = inject(ReviewsJson);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder).nonNullable;
  @ViewChild('ventana') private ventana!: ElementRef<HTMLElement>;
  private modal?: ModalResena;
  private origen?: HTMLElement;

  readonly datos = signal<DatosResenas>({ resenas: [], solicitudes: [] });
  readonly filas = computed(() => filasResenas(this.datos()));
  readonly busqueda = signal('');
  readonly filtro = signal('');
  readonly visibles = computed(() => this.filas().filter(fila =>
    (!this.filtro() || fila.resena.calificacion === Number(this.filtro())) && buscarResena(fila, this.busqueda())));
  readonly disponibles = computed(() => this.datos().solicitudes.filter(s =>
    !s.problema && !this.datos().resenas.some(r => mismoId(r.solicitudId, s.id))));
  readonly cargando = signal(false);
  readonly errorCarga = signal('');
  readonly operacion = signal('');
  readonly mensaje = signal('');
  readonly error = signal('');
  readonly errorFormulario = signal('');
  readonly original = signal<Resena | null>(null);
  readonly opciones = ['Muy malo', 'Malo', 'Regular', 'Bueno', 'Excelente'];
  readonly formulario = this.fb.group({
    solicitudId: ['', Validators.required],
    titulo: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(80)]],
    calificacion: [0, [Validators.required, Validators.min(1), Validators.max(5), Validators.pattern(/^[1-5]$/)]],
    comentario: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
    recomienda: false
  });

  get seleccion() {
    return this.datos().solicitudes.find(s => mismoId(s.id, this.formulario.controls.solicitudId.value));
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.api.cargarDatos().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.cargando.set(false))).subscribe({
      next: datos => this.datos.set(datos),
      error: () => this.errorCarga.set('No se pudieron cargar las reseñas. Revisa la conexión con JSON Server.')
    });
  }

  abrir(origen: HTMLElement, resena?: Resena): void {
    this.mensaje.set('');
    this.error.set('');
    this.errorFormulario.set('');
    if (typeof bootstrap === 'undefined') {
      this.error.set('No se pudo cargar Bootstrap para abrir el formulario. Recarga la página.');
      return;
    }
    this.origen = origen;
    this.original.set(resena ?? null);
    this.formulario.reset({
      solicitudId: resena?.solicitudId ?? '', titulo: resena?.titulo ?? '',
      calificacion: resena?.calificacion ?? 0, comentario: resena?.comentario ?? '',
      recomienda: resena?.recomienda ?? false
    });
    this.modal ??= new bootstrap.Modal(this.ventana.nativeElement, { backdrop: 'static', keyboard: false });
    this.modal.show();
  }

  cerrar(): void {
    if (!this.operacion()) this.ocultar();
  }

  private ocultar(): void {
    this.modal?.hide();
    this.origen?.focus();
  }

  guardar(): void {
    if (this.operacion()) return;
    const controles = this.formulario.controls;
    controles.titulo.setValue(controles.titulo.value.trim());
    controles.comentario.setValue(controles.comentario.value.trim());
    this.errorFormulario.set('');
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const campos = this.formulario.getRawValue();
    const original = this.original();
    const solicitudId = original?.solicitudId ?? campos.solicitudId;
    this.operacion.set(original ? 'Actualizando reseña…' : 'Guardando reseña…');
    this.api.cargarDatos().pipe(
      switchMap(datos => {
        this.datos.set(datos);
        const actual = original && datos.resenas.find(r => mismoId(r.id, original.id));
        const solicitud = datos.solicitudes.find(s => mismoId(s.id, solicitudId));
        let problema = solicitud?.problema ?? 'La solicitud ya no existe.';
        if (original && (!actual || !mismoId(actual.solicitudId, solicitudId))) {
          problema = 'La reseña cambió o fue eliminada. Vuelve a abrirla desde la tabla.';
        } else if (datos.resenas.some(r => mismoId(r.solicitudId, solicitudId) && !mismoId(r.id, original?.id))) {
          problema = 'Esta solicitud ya tiene una reseña registrada.';
        }
        if (problema) {
          this.errorFormulario.set(problema);
          return EMPTY;
        }
        const resena: Resena = {
          ...campos, solicitudId, fechaPublicacion: actual?.fechaPublicacion ?? formatDate(new Date(), 'yyyy-MM-dd', 'en-US')
        };
        return actual?.id != null ? this.api.actualizarResena(actual.id, resena) : this.api.crearResena(resena);
      }),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.operacion.set(''))
    ).subscribe({
      next: guardada => {
        this.datos.update(datos => ({ ...datos, resenas: original
          ? datos.resenas.map(r => mismoId(r.id, guardada.id) ? guardada : r)
          : [...datos.resenas, guardada] }));
        this.mensaje.set(original ? 'Reseña actualizada.' : 'Reseña registrada.');
        this.ocultar();
      },
      error: () => this.errorFormulario.set(original
        ? 'No se pudo actualizar la reseña. Revisa la conexión e inténtalo de nuevo.'
        : 'No se pudo registrar la reseña. Revisa la conexión e inténtalo de nuevo.')
    });
  }

  eliminar(resena: Resena): void {
    if (resena.id == null || this.operacion() || !window.confirm(`¿Eliminar la reseña «${resena.titulo}»?`)) return;
    this.mensaje.set('');
    this.error.set('');
    this.operacion.set('Eliminando reseña…');
    this.api.eliminarResena(resena.id).pipe(
      takeUntilDestroyed(this.destroyRef), finalize(() => this.operacion.set(''))
    ).subscribe({
      next: () => {
        this.datos.update(datos => ({ ...datos, resenas: datos.resenas.filter(r => !mismoId(r.id, resena.id)) }));
        this.mensaje.set('Reseña eliminada.');
      },
      error: () => this.error.set('No se pudo eliminar la reseña. Revisa la conexión e inténtalo de nuevo.')
    });
  }

  ngOnDestroy(): void {
    this.modal?.hide();
    this.modal?.dispose();
  }
}
