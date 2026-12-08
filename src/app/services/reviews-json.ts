
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { Resena } from '../models/Review';

export interface SolicitudParaResena {
  id: string;
  autor: string;
  servicio: string;
  profesional: string;
  fechaServicio: string;
  problema: string;
}

export interface DatosResenas {
  resenas: Resena[];
  solicitudes: SolicitudParaResena[];
}

export function mismoId(a: unknown, b: unknown): boolean {
  return a != null && b != null && String(a) === String(b);
}

export function filasResenas(datos: DatosResenas) {
  return datos.resenas.map(resena => {
    const solicitud = datos.solicitudes.find(
      item => mismoId(item.id, resena.solicitudId)
    );

    let problema = solicitud?.problema ?? 'La solicitud ya no existe.';

    if (
      !problema &&
      datos.resenas.filter(
        item => mismoId(item.solicitudId, resena.solicitudId)
      ).length > 1
    ) {
      problema = 'Hay varias reseñas para la misma solicitud.';
    }

    const titulo = resena.titulo?.trim() ?? '';
    const comentario = resena.comentario?.trim() ?? '';

    if (
      !problema &&
      (
        !Number.isInteger(resena.calificacion) ||
        resena.calificacion < 1 ||
        resena.calificacion > 5 ||
        titulo.length < 5 ||
        titulo.length > 80 ||
        comentario.length < 10 ||
        comentario.length > 500 ||
        typeof resena.recomienda !== 'boolean' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(resena.fechaPublicacion)
      )
    ) {
      problema = 'Revisa los datos de la reseña.';
    }

    return { resena, solicitud, problema };
  });
}

export function buscarResena(
  fila: ReturnType<typeof filasResenas>[number],
  texto: string
): boolean {

  const normalizar = (valor: string) =>
    valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  const campos = [
    fila.solicitud?.autor,
    fila.solicitud?.profesional,
    fila.solicitud?.servicio,
    fila.resena.titulo,
    fila.resena.comentario
  ];

  return normalizar(campos.join(' ')).includes(normalizar(texto));
}

@Injectable({ providedIn: 'root' })
export class ReviewsJson {

  private readonly baseUrl = 'https://oficio-conecta-app.onrender.com';
  private readonly url = `${this.baseUrl}/reviews`;
  private readonly http = inject(HttpClient);

  getResenas(): Observable<Resena[]> {
    return this.http.get<Resena[]>(this.url);
  }

  getResenaById(id: number): Observable<Resena> {
    return this.http.get<Resena>(`${this.url}/${id}`);
  }

  crearResena(resena: Resena): Observable<Resena> {
    return this.http.post<Resena>(this.url, resena);
  }

  actualizarResena(id: number, resena: Resena): Observable<Resena> {
    return this.http.put<Resena>(
      `${this.url}/${id}`,
      { ...resena, id }
    );
  }

  eliminarResena(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  cargarDatos(): Observable<DatosResenas> {

    return forkJoin({

      resenas: this.getResenas(),

      solicitudes: this.http.get<{
        id: number | string;
        usuarioId: number | string;
        servicioId: number | string;
        estado: string;
        fechaServicio: string;
      }[]>(`${this.baseUrl}/requests`),

      servicios: this.http.get<{
        id: number | string;
        usuarioId: number | string;
        nombre: string;
      }[]>(`${this.baseUrl}/services`),

      usuarios: this.http.get<{
        id: number | string;
        nombre: string;
        apellido: string;
      }[]>(`${this.baseUrl}/users`)

    }).pipe(

      map(({ resenas, solicitudes, servicios, usuarios }) => ({

        resenas,

        solicitudes: solicitudes
          .filter(s => s.id != null)
          .map(s => {

            const servicio = servicios.find(
              item => mismoId(item.id, s.servicioId)
            );

            const autor = usuarios.find(
              item => mismoId(item.id, s.usuarioId)
            );

            const proveedor = usuarios.find(
              item => mismoId(item.id, servicio?.usuarioId)
            );

            let problema = '';

            if (!servicio) {
              problema = 'El servicio ya no existe.';

            } else if (!autor || !proveedor) {
              problema = 'Falta el solicitante o el profesional.';

            } else if (mismoId(autor.id, proveedor.id)) {
              problema = 'No se puede reseñar un servicio propio.';

            } else if (s.estado !== 'Completada') {
              problema = 'La solicitud no está completada.';
            }

            return {
              id: String(s.id),

              servicio: servicio?.nombre ?? 'Servicio desconocido',

              autor: autor
                ? `${autor.nombre} ${autor.apellido}`
                : 'Usuario desconocido',

              profesional: proveedor
                ? `${proveedor.nombre} ${proveedor.apellido}`
                : 'Profesional desconocido',

              fechaServicio: s.fechaServicio,

              problema
            };
          })
      }))
    );
  }
}
