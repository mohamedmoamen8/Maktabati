import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormField, form, email, required } from '@angular/forms/signals';
import type { FieldTree } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../services/auth-service';

interface ForgotPasswordModel {
  email: string;
}

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [FormField, RouterLink, TranslatePipe],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css',
})
export class ForgotPassword {
  private readonly authService = inject(AuthService);
  private readonly translate = inject(TranslateService);

  readonly model = signal<ForgotPasswordModel>({ email: '' });
  readonly form = form(this.model, (m) => {
    required(m.email);
    email(m.email);
  });

  readonly submitted = signal(false);
  readonly submitting = signal(false);
  readonly sent = signal(false);
  readonly apiErrorKey = signal<string | null>(null);
  readonly apiErrorText = signal<string | null>(null);

  showError<T>(field: FieldTree<T>): boolean {
    const state = field();
    return (this.submitted() || state.touched() || state.dirty()) && state.invalid();
  }

  fieldError<T>(field: FieldTree<T>): string | null {
    const errors = field().errors();
    if (errors.length === 0) return null;
    const error = errors[0];
    switch (error.kind) {
      case 'required':
        return this.translate.instant('auth.errors.required');
      case 'email':
        return this.translate.instant('auth.errors.email');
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

    try {
      await this.authService.forgotPassword(this.model().email);
      this.sent.set(true);
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      if (typeof httpError.error?.message === 'string') {
        this.apiErrorText.set(httpError.error.message);
      } else {
        this.apiErrorKey.set('auth.genericError');
      }
    } finally {
      this.submitting.set(false);
    }
  }
}
