import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../services/auth-service';

const adminLinks = [
  { path: '/admin', labelKey: 'nav.dashboard', icon: '📊' },
  { path: '/admin/books', labelKey: 'nav.books', icon: '📚' },
  { path: '/admin/books/new', labelKey: 'nav.addBook', icon: '➕' },
  { path: '/admin/books', labelKey: 'nav.importGutendex', icon: '🔍' },
  { path: '/admin/categories', labelKey: 'nav.categories', icon: '🏷️' },
  { path: '/admin/authors', labelKey: 'nav.authors', icon: '✍️' },
  { path: '/admin/users', labelKey: 'nav.users', icon: '👥' },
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
