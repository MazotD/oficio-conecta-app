import { Routes } from '@angular/router';
import { Home } from './components/pages/home/home';
import { AdminLayout } from './components/layout/admin-layout/admin-layout';
import { AdminHome } from './components/pages/admin-home/admin-home';
import { Login } from './components/users/login/login';
import { CrudUsers } from './components/users/crud-users/crud-users';
import { CrudServices } from './components/services/crud-services/crud-services';
import { UserDetail } from './components/users/user-detail/user-detail';
import { Register } from './components/users/register/register';
import { ProfessionalCatalog } from './components/users/professional-catalog/professional-catalog';
import { CrudRequests } from './components/requests/crud-requests/crud-requests';

export const routes: Routes = [
  { path: 'inicio', component: Home },
  { path: 'opiniones', loadComponent: () => import('./components/reviews/review-catalog/review-catalog').then(m => m.ReviewCatalog) },
  { path: 'login', component: Login },
  { path: 'registro', component: Register },
  { path: 'perfil', component: UserDetail, data: { modo: 'perfil' } },
  { path: 'servicios', loadComponent: () => import('./components/services/service-catalog/service-catalog').then(m => m.ServiceCatalog) },
  { path: 'profesionales', component: ProfessionalCatalog },
  { path: 'profesionales/:id', component: UserDetail, data: { modo: 'profesional' } },
  { path: 'administracion', component: AdminLayout,
    children: [
      { path: 'inicio', component: AdminHome },
      { path: 'usuarios', component: CrudUsers },
      { path: 'usuarios/:id', component: UserDetail, data: { modo: 'detalle' } },
      { path: 'servicios', component: CrudServices},
      { path: 'solicitudes', component: CrudRequests },
      { path: 'resenas', loadComponent: () => import('./components/reviews/crud-reviews/crud-reviews').then(m => m.CrudReviews) },
      { path: '', redirectTo: 'inicio', pathMatch: 'full' }
    ]
  },
  { path: '', redirectTo: 'inicio', pathMatch: 'full' },
  { path: '**', redirectTo: 'inicio' }
];
