import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../services/auth-service';

interface AdminLink {
  id: string;
  path: string;
  labelKey: string;
  icon: string;
  queryParams?: Record<string, string>;
  exact?: boolean;
}

const adminLinks: AdminLink[] = [
  { id: 'dashboard', path: '/admin', labelKey: 'nav.dashboard', icon: '📊', exact: true },
  { id: 'books', path: '/admin/books', labelKey: 'nav.books', icon: '📚' },
  { id: 'addBook', path: '/admin/books/new', labelKey: 'nav.addBook', icon: '➕' },
  { id: 'importGutendex', path: '/admin/books', labelKey: 'nav.importGutendex', icon: '🔍', queryParams: { import: 'open' } },
  { id: 'categories', path: '/admin/categories', labelKey: 'nav.categories', icon: '🏷️' },
  { id: 'authors', path: '/admin/authors', labelKey: 'nav.authors', icon: '✍️' },
  { id: 'users', path: '/admin/users', labelKey: 'nav.users', icon: '👥' },
];

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  styleUrl: './sidebar.css',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  private readonly translate = inject(TranslateService);
  readonly authService = inject(AuthService);
  readonly links = adminLinks;
}
