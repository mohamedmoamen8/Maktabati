import { Routes } from '@angular/router';
import { authGuard } from './guard/auth-guard';
import { guestGuard } from './guard/guest-guard';
import { roleGuard } from './guard/role-guard';
import { MainLayout } from './layouts/main-layout/main-layout';
import { AdminLayout } from './layouts/admin-layout/admin-layout';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/home/home').then((m) => m.Home),
      },
      {
        path: 'catalog',
        loadComponent: () => import('./pages/books/books').then((m) => m.Books),
      },
      {
        path: 'books/:id',
        loadComponent: () => import('./pages/book-details/book-details').then((m) => m.BookDetails),
      },
      {
        path: 'my-library',
        canActivate: [authGuard],
        loadComponent: () => import('./pages/my-library/my-library').then((m) => m.MyLibrary),
      },
      {
        path: 'report',
        canActivate: [authGuard],
        loadComponent: () => import('./pages/report/report').then((m) => m.Report),
      },
      {
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () => import('./pages/auth/login/login').then((m) => m.Login),
      },
      {
        path: 'signup',
        canActivate: [guestGuard],
        loadComponent: () => import('./pages/auth/signup/signup').then((m) => m.Signup),
      },
      {
        path: 'confirm-email',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/auth/confirm-email/confirm-email').then((m) => m.ConfirmEmail),
      },
      {
        path: 'forgot-password',
        loadComponent: () => import('./pages/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
      },
      {
        path: 'reset-password',
        loadComponent: () => import('./pages/auth/reset-password/reset-password').then((m) => m.ResetPassword),
      },
    ],
  },
  {
    path: 'read/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/reader/reader').then((m) => m.Reader),
  },
  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [authGuard, roleGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/admin/admin-dashboard/admin-dashboard').then((m) => m.AdminDashboard),
      },
      {
        path: 'books',
        loadComponent: () =>
          import('./pages/admin/manage-books/manage-books').then((m) => m.ManageBooks),
      },
      {
        path: 'books/new',
        loadComponent: () => import('./pages/admin/book-form/book-form').then((m) => m.BookForm),
        canDeactivate: [
          (component: { canDeactivate?: () => boolean }) => component.canDeactivate?.() ?? true,
        ],
      },
      {
        path: 'books/:id/edit',
        loadComponent: () => import('./pages/admin/book-form/book-form').then((m) => m.BookForm),
        canDeactivate: [
          (component: { canDeactivate?: () => boolean }) => component.canDeactivate?.() ?? true,
        ],
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./pages/admin/admin-categories/admin-categories').then((m) => m.AdminCategories),
      },
      {
        path: 'authors',
        loadComponent: () =>
          import('./pages/admin/admin-authors/admin-authors').then((m) => m.AdminAuthors),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./pages/admin/admin-users/admin-users').then((m) => m.AdminUsers),
      },
    ],
  },
  { path: '**', loadComponent: () => import('./pages/error/error').then((m) => m.ErrorPage) },
];
