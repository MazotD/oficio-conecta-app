export interface Servicio {
    id?: number;
    usuarioId: number;
    nombre: string;
    descripcion: string;
    precio: number;
    disponible: boolean;
    fechaRegistro: string;
}

export interface ServicioPublico extends Servicio {
    profesional: string;
    oficio: string;
    ubicacion: string;
    sectores: string[];
    telefono: string;
}