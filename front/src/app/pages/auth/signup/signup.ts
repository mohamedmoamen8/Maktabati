import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  FormField,
  form,
  maxLength,
  minLength,
  required,
  email,
  validate,
} from '@angular/forms/signals';
import type { FieldTree } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../services/auth-service';

interface SignupModel {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [FormField, RouterLink, TranslatePipe],
  templateUrl: './signup.html',
  styleUrl: './signup.css',
})
export class Signup {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  readonly model = signal<SignupModel>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  readonly form = form(this.model, (signup) => {
    required(signup.name);
    minLength(signup.name, 3);
    maxLength(signup.name, 30);
    required(signup.email);
    email(signup.email);
    required(signup.password);
    minLength(signup.password, 8);
    required(signup.confirmPassword);
    validate(signup.confirmPassword, (ctx) => {
      if (!ctx.valueOf(signup.confirmPassword)) {
        return;
      }
      return ctx.valueOf(signup.password) === ctx.valueOf(signup.confirmPassword)
        ? undefined
        : { kind: 'passwordMismatch' };
    });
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
      case 'maxLength': {
        const maxLengthError = error as unknown as { maxLength: number };
        return this.translate.instant('auth.errors.maxlength', { max: maxLengthError.maxLength });
      }
      case 'passwordMismatch':
        return this.translate.instant('auth.errors.passwordMismatch');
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

    const { name: nameValue, email: emailValue, password: passwordValue } = this.model();
const email = emailValue.trim().toLowerCase();
      try {
        await this.authService.signup({
          name: nameValue.trim(),
          email,
          password: passwordValue,
        });
        sessionStorage.setItem('maktabati-pending-email', email);
        await this.router.navigateByUrl(`/confirm-email?email=${encodeURIComponent(email)}`);
      } catch (error) {
      const httpError = error as HttpErrorResponse;
      if (httpError.status === 409) {
        this.apiErrorKey.set('auth.emailExists');
      } else if (typeof httpError.error?.message === 'string') {
        this.apiErrorText.set(httpError.error.message);
      } else {
        this.apiErrorKey.set('auth.genericError');
      }
    } finally {
      this.submitting.set(false);
    }
  }
}
