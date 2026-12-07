
export interface SolicitudServicio {

    id?: string;

    usuarioId: string;
    servicioId: string;

    descripcion: string;
    ubicacion: string;

    fechaSolicitud: string;
    fechaServicio: string;

    estado: string;

}
