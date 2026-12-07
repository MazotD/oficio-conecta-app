export interface User {

    id?:number;
    cedula:string;
    contrasena:string;

    nombre:string;
    apellido:string;
    correo:string;
    telefono:string;
    ubicacion:string;
    imagenPerfil:string;
    
    activo:boolean;
    fechaRegistro:string;

    descripcionProfesional?:string;
    oficioId?:number;
    horarioAtencion?:string;
    aniosExperiencia?:number;
    disponibilidad?:boolean;
    sectoresAtencion?:string[];
    certificaciones?:string[];

}