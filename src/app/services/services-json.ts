import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';

import { Oficio } from '../models/Oficio';
import { Servicio, ServicioPublico } from '../models/service';
import { User } from '../models/User';

@Injectable({
    providedIn: 'root',
})
export class ServicesJson {
      private apiUrl = 'https://oficio-conecta-app.onrender.com';

    constructor(private http: HttpClient) { }

    getServicios(): Observable<Servicio[]> {
        return this.http.get<Servicio[]>(`${this.apiUrl}/services`);
    }

    getUsuarios(): Observable<User[]> {
        return this.http.get<User[]>(`${this.apiUrl}/users`);
    }

    getOficios(): Observable<Oficio[]> {
        return this.http.get<Oficio[]>(`${this.apiUrl}/oficios`);
    }

    crearServicio(servicio: Servicio): Observable<Servicio> {
        return this.http.post<Servicio>(`${this.apiUrl}/services`, servicio);
    }

    actualizarServicio(id: number, servicio: Servicio): Observable<Servicio> {
        return this.http.put<Servicio>(`${this.apiUrl}/services/${id}`, {
            ...servicio,
            id
        });
    }

    eliminarServicio(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/services/${id}`);
    }

    getCatalogoPublico(): Observable<{ servicios: ServicioPublico[]; oficios: Oficio[] }> {
        return forkJoin({
            servicios: this.getServicios(),
            usuarios: this.getUsuarios(),
            oficios: this.getOficios()
        }).pipe(
            map(({ servicios, usuarios, oficios }) => {
                const oficiosActivos = oficios.filter(oficio => oficio.activo);
                const publicaciones: ServicioPublico[] = [];

                for (const servicio of servicios) {
                    const persona = usuarios.find(usuario => String(usuario.id) === String(servicio.usuarioId));

                    if (!servicio.disponible || !persona?.activo || persona.disponibilidad === false) {
                        continue;
                    }

                    const oficio = oficiosActivos.find(item => String(item.id) === String(persona.oficioId));
                    if (!oficio) continue;

                    publicaciones.push({
                        ...servicio,
                        profesional: `${persona.nombre} ${persona.apellido}`,
                        oficio: oficio.nombre,
                        ubicacion: persona.ubicacion,
                        sectores: persona.sectoresAtencion ?? [],
                        telefono: persona.telefono
                    });
                }

                return { servicios: publicaciones, oficios: oficiosActivos };
            })
        );
    }
}