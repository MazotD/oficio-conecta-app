
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { SolicitudServicio } from '../models/Request';

@Injectable({
    providedIn: 'root',
})
export class RequestsJson {

    private apiUrl = 'https://oficio-conecta-app.onrender.com/requests';

    constructor(private http: HttpClient) { }

    getSolicitudes(): Observable<SolicitudServicio[]> {
        return this.http.get<SolicitudServicio[]>(this.apiUrl);
    }

    crearSolicitud(solicitud: SolicitudServicio): Observable<SolicitudServicio> {
        return this.http.post<SolicitudServicio>(this.apiUrl, solicitud);
    }

    actualizarSolicitud(id: string, solicitud: SolicitudServicio): Observable<SolicitudServicio> {
        return this.http.put<SolicitudServicio>(`${this.apiUrl}/${id}`, {
            ...solicitud,
            id
        });
    }

    eliminarSolicitud(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

}
