import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormField, form, email, minLength, required } from '@angular/forms/signals';
import type { FieldTree } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../services/auth-service';

interface LoginModel {
  email: string;
  password: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormField, RouterLink, TranslatePipe],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);

  readonly model = signal<LoginModel>({ email: '', password: '' });
  readonly form = form(this.model, (login) => {
    required(login.email);
    email(login.email);
    required(login.password);
    minLength(login.password, 8);
  });

  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly apiErrorKey = signal<string | null>(null);
  readonly apiErrorText = signal<string | null>(null);

  showError<T>(field: FieldTree<T>): boolean {
    const state = field();
    return (this.submitted() || state.touched() || state.dirty()) && state.invalid();
  }

  fieldError<T>(field: FieldTree<T>): string | null {
    const errors = field().errors();
    if (errors.length === 0) {
      return null;
    }
    const error = errors[0];
    switch (error.kind) {
      case 'required':
        return this.translate.instant('auth.errors.required');
      case 'email':
        return this.translate.instant('auth.errors.email');
      case 'minLength': {
        const minLengthError = error as unknown as { minLength: number };
        return this.translate.instant('auth.errors.minlength', { min: minLengthError.minLength });
      }
      default:
        return this.translate.instant('auth.errors.required');
    }
  }

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();

    if (this.form().invalid()) {
      this.submitted.set(true);
      return;
    }

    this.submitting.set(true);
    this.apiErrorKey.set(null);
    this.apiErrorText.set(null);

    const { email: emailValue, password: passwordValue } = this.model();
    try {
      await this.authService.login({ email: emailValue, password: passwordValue });
      await this.router.navigateByUrl(this.returnUrl());
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      if (httpError.status === 401) {
        this.apiErrorKey.set('auth.invalidCredentials');
      } else if (typeof httpError.error?.message === 'string') {
        this.apiErrorText.set(httpError.error.message);
      } else {
        this.apiErrorKey.set('auth.genericError');
      }
    } finally {
      this.submitting.set(false);
    }
  }

  private returnUrl(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')) {
      return returnUrl;
    }
    return this.authService.isAdmin() ? '/admin' : '/';
  }
}
