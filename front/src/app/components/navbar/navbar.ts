import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../services/auth-service';
import { LanguageService } from '../../services/language-service';
import { ToastService } from '../../services/toast-service';
import { LanguageSwitcher } from '../language-switcher/language-switcher';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, TranslatePipe, LanguageSwitcher],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  readonly languageService = inject(LanguageService);
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  private readonly translate = inject(TranslateService);

  userInitial(): string {
    return (this.authService.currentUser()?.name ?? 'M').charAt(0).toUpperCase();
  }

  onLogout(): void {
    this.authService.logout();
    this.toastService.show(String(this.translate.instant('auth.loggedOut')));
    this.router.navigateByUrl('/');
  }

  onSearch(value: string): void {
    const search = value.trim();
    this.router.navigate(['/catalog'], {
      queryParams: search ? { search } : null,
    });
  }
}
