import { User } from '../../../models/User';
import { Oficio } from '../../../models/Oficio';
import { Component, EventEmitter, inject, Input, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({  
  standalone: true,
  imports: [ReactiveFormsModule],
  selector: 'app-user-form',
  styleUrl: './user-form.css',
  templateUrl: './user-form.html',
})
export class UserForm {
  // DATOS RECIBIDOS DEL COMPONENTE PADRE
  @Input() user: User | null = null;
  @Input() oficios: Oficio[] = [];
  @Input() modo: 'crear' | 'editar' | 'registro' | 'perfil' = 'crear';
  
  // ENVIAR DATOS AL COMPONENTE PADRE
  @Output() saveUser = new EventEmitter<User>();

  // FORMULARIO
  formUser!: FormGroup;
  formBuilder = inject(FormBuilder);
  ocultarContrasena = true;

  constructor() {}

  ngOnInit(): void {
    this.initForm();
    this.resetForm();
  }

  // DETECTAR CAMBIOS EN LOS INPUTS
  ngOnChanges(changes: SimpleChanges): void {
    if (this.formUser &&
        (changes['user'] || changes['modo'])) {
      this.resetForm();
    }
  }

  // INICIALIZAR FORMULARIO
  initForm(): void {
    this.formUser = this.formBuilder.group({
      // DATOS PERSONALES
      cedula: ['', [
        Validators.required,
        Validators.pattern(/^[0-9]{10}$/)
      ]],

      contrasena: ['', [
        Validators.required
      ]],

      nombre: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50)
      ]],

      apellido: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50)
      ]],

      correo: ['', [
        Validators.required,
        Validators.email
      ]],

      telefono: ['', [
        Validators.required,
        Validators.pattern(/^[0-9]{10}$/)
      ]],

      ubicacion: ['', [
        Validators.required
      ]],
      imagenPerfil: [''],
      activo: [true],

      // CONTROL DEL FORMULARIO
      ofreceServicios: [false],

      // DATOS PROFESIONALES
      profesional: this.formBuilder.group({
        descripcionProfesional: ['', [
          Validators.maxLength(500)
        ]],

        oficioId: [null, [
          Validators.required
        ]],

        horarioAtencion: [''],

        aniosExperiencia: [null, [
          Validators.min(0),
          Validators.pattern(/^[0-9]+$/)
        ]],

        disponibilidad: [true],
        sectoresAtencion: [''],
        certificaciones: ['']
      })
    });
  }

  // DETERMINAR SI ESTAMOS CREANDO UN USUARIO
  get esCreacion(): boolean {
    return this.modo === 'crear' ||
          this.modo === 'registro';
  }

  // DETERMINAR SI ESTAMOS EDITANDO UN USUARIO
  get esEdicion(): boolean {
    return this.modo === 'editar' ||
          this.modo === 'perfil';
  }

  // DETERMINAR SI ESTAMOS EN ADMINISTRACIÓN
  get esAdministracion(): boolean {
    return this.modo === 'crear' ||
          this.modo === 'editar';
  }

  // DETERMINAR SI ESTAMOS EN EL PERFIL PERSONAL
  get esPerfil(): boolean {
    return this.modo === 'perfil';
  }

  // DETERMINAR SI ES PROFESIONAL
  get esProfesional(): boolean {
    return this.formUser.get('ofreceServicios')?.value === true;
  }

  // REINICIAR FORMULARIO
  resetForm(): void {
    this.ocultarContrasena = true;
    this.formUser.reset({
      cedula: '',
      contrasena: '',
      nombre: '',
      apellido: '',
      correo: '',
      telefono: '',
      ubicacion: '',
      imagenPerfil: '',
      activo: true,
      ofreceServicios: false,
      profesional: {
        descripcionProfesional: '',
        oficioId: null,
        horarioAtencion: '',
        aniosExperiencia: null,
        disponibilidad: true,
        sectoresAtencion: '',
        certificaciones: ''
      }
    });

    // CARGAR DATOS EN MODO EDITAR O PERFIL
    if (this.esEdicion && this.user != null) {
      this.formUser.patchValue({
        cedula: this.user.cedula,
        contrasena: '',
        nombre: this.user.nombre,
        apellido: this.user.apellido,
        correo: this.user.correo,
        telefono: this.user.telefono,
        ubicacion: this.user.ubicacion,
        imagenPerfil: this.user.imagenPerfil,
        activo: this.user.activo,
        ofreceServicios: this.user.oficioId != null,
        profesional: {
          descripcionProfesional: this.user.descripcionProfesional ?? '',
          oficioId: this.user.oficioId ?? null,
          horarioAtencion: this.user.horarioAtencion ?? '',
          aniosExperiencia: this.user.aniosExperiencia ?? null,
          disponibilidad: this.user.disponibilidad ?? true,
          sectoresAtencion: this.user.sectoresAtencion?.join(', ') ?? '',
          certificaciones: this.user.certificaciones?.join(', ') ?? ''
        }
      });
    }

    // CONFIGURAR VALIDACIÓN DE CONTRASEÑA
    const contrasena = this.formUser.get('contrasena');
    if (this.esCreacion) {
      contrasena?.setValidators([Validators.required]);
    } else {
      contrasena?.clearValidators();
    }
    contrasena?.updateValueAndValidity();
    // HABILITAR O DESHABILITAR DATOS PROFESIONALES
    this.changeProfessional();
  }


  // MOSTRAR U OCULTAR CONTRASEÑA
  alternarContrasena(): void {
    this.ocultarContrasena = !this.ocultarContrasena;
  }

  // CONTROLAR CAMPOS PROFESIONALES
  changeProfessional(): void {
    const profesional = this.formUser.get('profesional');
    if (this.esProfesional) {
      profesional?.enable();
    } else {
      profesional?.disable();
    }
  }


  // GUARDAR FORMULARIO
  
save(): void {
  if (this.formUser.invalid) {
    this.formUser.markAllAsTouched();
    return;
  }

  // COMPROBAR QUE EXISTA EL USUARIO AL EDITAR
  if (this.esEdicion && this.user?.id == null) {
    return;
  }

  const data = this.formUser.getRawValue();

  // CONSTRUIR OBJETO USER
  const usuario: User = {
    cedula: data.cedula,
    contrasena: this.esEdicion
      ? data.contrasena || this.user!.contrasena
      : data.contrasena,
    nombre: data.nombre,
    apellido: data.apellido,
    correo: data.correo,
    telefono: data.telefono,
    ubicacion: data.ubicacion,
    imagenPerfil: data.imagenPerfil,
    activo: this.esAdministracion
      ? data.activo
      : this.esPerfil
        ? this.user!.activo
        : true,
    fechaRegistro: this.esEdicion
      ? this.user!.fechaRegistro
      : new Date().toISOString().split('T')[0]
  };

  // CONSERVAR ID AL EDITAR
  if (this.esEdicion && this.user?.id != null) {
    usuario.id = this.user.id;
  }

  // AGREGAR DATOS PROFESIONALES
  if (this.esProfesional) {
    const profesional = data.profesional;
    usuario.descripcionProfesional = profesional.descripcionProfesional;
    usuario.oficioId = profesional.oficioId;
    usuario.horarioAtencion = profesional.horarioAtencion;
    usuario.aniosExperiencia = profesional.aniosExperiencia ?? undefined;
    usuario.disponibilidad = profesional.disponibilidad;
    usuario.sectoresAtencion = this.toArray(profesional.sectoresAtencion);
    usuario.certificaciones = this.toArray(profesional.certificaciones);
  }
  // ENVIAR USUARIO AL COMPONENTE PADRE
  this.saveUser.emit(usuario);
}


  // CONVERTIR TEXTO SEPARADO POR COMAS EN ARREGLO
  private toArray(value: string | null | undefined): string[] {
    return (value ?? '')
      .split(',')
      .map(item => item.trim())
      .filter(item => item !== '');
  }
}