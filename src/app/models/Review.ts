export interface Resena {
  id?: number;
  solicitudId: string;
  titulo: string;
  calificacion: number;
  comentario: string;
  recomienda: boolean;
  fechaPublicacion: string;
}
