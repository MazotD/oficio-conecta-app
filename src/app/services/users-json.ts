
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';

import { User } from '../models/User';
import { Oficio } from '../models/Oficio';

@Injectable({
  providedIn: 'root',
})
export class UsersJson {

  private usersUrl = 'https://oficio-conecta-app.onrender.com/users';
  private oficiosUrl = 'https://oficio-conecta-app.onrender.com/oficios';

  constructor(private http: HttpClient) {}

  // OBTENER TODOS LOS USUARIOS
  getUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.usersUrl);
  }

  // OBTENER TODOS LOS OFICIOS
  getOficios(): Observable<Oficio[]> {
    return this.http.get<Oficio[]>(this.oficiosUrl);
  }

  // OBTENER USUARIOS INCLUYENDO EL NOMBRE DEL OFICIO
  getUsersWithOficios(): Observable<(User & { oficioNombre: string })[]> {
    return forkJoin([
      this.getUsers(),
      this.getOficios()
    ]).pipe(
      map(([users, oficios]) =>
        users.map(user => ({
          ...user,
          oficioNombre: user.oficioId != null
            ? oficios.find(o => o.id === user.oficioId)?.nombre
              ?? 'Oficio no encontrado'
            : 'Sin oficio'
        }))
      )
    );
  }

  // OBTENER USUARIOS ACTIVOS
  getActiveUsers(): Observable<User[]> {
    return this.getUsers().pipe(
      map(users => users.filter(u => u.activo === true))
    );
  }

  // OBTENER OFICIOS ACTIVOS
  getActiveOficios(): Observable<Oficio[]> {
    return this.getOficios().pipe(
      map(oficios => oficios.filter(o => o.activo === true))
    );
  }

  // OBTENER PROFESIONALES ACTIVOS
  getProfessionals(): Observable<User[]> {
    return this.getUsers().pipe(
      map(users => users.filter(
        u => u.activo === true && u.oficioId != null
      ))
    );
  }

  // OBTENER USUARIO POR ID
  getUserById(id: number): Observable<User> {
    return this.http.get<User>(`${this.usersUrl}/${id}`);
  }

  // BUSCAR USUARIOS
  searchUsers(parametro: string): Observable<User[]> {
    const busqueda = parametro.toLowerCase().trim();

    return this.getUsers().pipe(
      map(users => users.filter(u =>
        u.nombre.toLowerCase().includes(busqueda) ||
        u.apellido.toLowerCase().includes(busqueda) ||
        u.cedula.includes(busqueda) ||
        u.correo.toLowerCase().includes(busqueda) ||
        u.ubicacion.toLowerCase().includes(busqueda)
      ))
    );
  }

  // CREAR USUARIO
  addUser(user: User): Observable<User> {
    return this.http.post<User>(this.usersUrl, user);
  }

  // ACTUALIZAR USUARIO
  updateUser(user: User): Observable<User> {
    const urlUserAEditar = `${this.usersUrl}/${user.id}`;

    return this.http.put<User>(urlUserAEditar, user);
  }

  // ELIMINAR USUARIO
  deleteUser(id: number): Observable<void> {
    const urlUserAEliminar = `${this.usersUrl}/${id}`;

    return this.http.delete<void>(urlUserAEliminar);
  }

  // VERIFICAR CREDENCIALES PARA EL LOGIN
  verifyUser(
    cedula: string,
    contrasena: string
  ): Observable<User | undefined> {
    return this.getUsers().pipe(
      map(users => users.find(u =>
        u.cedula === cedula &&
        u.contrasena === contrasena
      ))
    );
  }

  // VERIFICAR SI EXISTE UNA CÉDULA REGISTRADA
  existsCedula(
    cedula: string,
    id?: number
  ): Observable<boolean> {
    return this.getUsers().pipe(
      map(users => users.some(u =>
        u.cedula === cedula &&
        u.id !== id
      ))
    );
  }

  // VERIFICAR SI EXISTE UN CORREO REGISTRADO
  existsCorreo(
    correo: string,
    id?: number
  ): Observable<boolean> {
    const correoBusqueda = correo.toLowerCase().trim();

    return this.getUsers().pipe(
      map(users => users.some(u =>
        u.correo.toLowerCase().trim() === correoBusqueda &&
        u.id !== id
      ))
    );
  }
}
