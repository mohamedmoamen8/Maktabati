import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  FormField,
  form,
  maxLength,
  minLength,
  readonly,
  required,
  email,
  validate,
} from '@angular/forms/signals';
import type { FieldTree } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../services/auth-service';

interface ConfirmEmailModel {
  email: string;
  code: string;
}

const PENDING_EMAIL_KEY = 'maktabati-pending-email';

@Component({
  selector: 'app-confirm-email',
  standalone: true,
  imports: [FormField, RouterLink, TranslatePipe],
  templateUrl: './confirm-email.html',
  styleUrl: './confirm-email.css',
})
export class ConfirmEmail {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);

  readonly model = signal<ConfirmEmailModel>({
    email:
      this.route.snapshot.queryParamMap.get('email') ??
      sessionStorage.getItem(PENDING_EMAIL_KEY) ??
      '',
    code: '',
  });
  readonly form = form(this.model, (confirm) => {
    required(confirm.email);
    email(confirm.email);
    readonly(confirm.email);
    required(confirm.code);
    minLength(confirm.code, 6);
    maxLength(confirm.code, 6);
    validate(confirm.code, (ctx) =>
      /^\d{6}$/.test(ctx.valueOf(confirm.code))
        ? undefined
        : { kind: 'codeDigits' },
    );
  });

  readonly submitting = signal(false);
  readonly resending = signal(false);
  readonly submitted = signal(false);
  readonly apiErrorText = signal<string | null>(null);
  readonly resendMessage = signal<string | null>(null);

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
      case 'minLength': {
        const minLengthError = error as unknown as { minLength: number };
        return this.translate.instant('auth.errors.minlength', {
          min: minLengthError.minLength,
        });
      }
      case 'maxLength': {
        const maxLengthError = error as unknown as { maxLength: number };
        return this.translate.instant('auth.errors.maxlength', {
          max: maxLengthError.maxLength,
        });
      }
      case 'codeDigits':
        return this.translate.instant('pages.confirmEmail.codeDigits');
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
    this.apiErrorText.set(null);
    this.resendMessage.set(null);

    const email = this.model().email.trim().toLowerCase();

    try {
      await this.authService.confirmEmail(email, this.model().code.trim());
      sessionStorage.removeItem(PENDING_EMAIL_KEY);
      await this.router.navigateByUrl('/');
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      if (httpError.status === 400) {
        this.apiErrorText.set(
          this.translate.instant('pages.confirmEmail.invalidCode'),
        );
      } else if (typeof httpError.error?.message === 'string') {
        this.apiErrorText.set(httpError.error.message);
      } else {
        this.apiErrorText.set(this.translate.instant('auth.genericError'));
      }
    } finally {
      this.submitting.set(false);
    }
  }

  async resend(): Promise<void> {
    this.resending.set(true);
    this.apiErrorText.set(null);
    this.resendMessage.set(null);

    try {
      await this.authService.resendVerification(
        this.model().email.trim().toLowerCase(),
      );
      this.resendMessage.set(
        this.translate.instant('pages.confirmEmail.resendSuccess'),
      );
    } catch {
      this.apiErrorText.set(this.translate.instant('auth.genericError'));
    } finally {
      this.resending.set(false);
    }
  }
}
