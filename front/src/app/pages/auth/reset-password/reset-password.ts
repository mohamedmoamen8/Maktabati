import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormField, form, minLength, required } from '@angular/forms/signals';
import type { FieldTree } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../services/auth-service';

interface ResetPasswordModel {
  password: string;
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [FormField, RouterLink, TranslatePipe],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.css',
})
export class ResetPassword {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);

  readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';
  readonly model = signal<ResetPasswordModel>({ password: '' });
  readonly form = form(this.model, (m) => {
    required(m.password);
    minLength(m.password, 8);
  });

  readonly submitted = signal(false);
  readonly submitting = signal(false);
  readonly done = signal(false);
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
      case 'minLength': {
        const minLengthError = error as unknown as { minLength: number };
        return this.translate.instant('auth.errors.minlength', {
          min: minLengthError.minLength,
        });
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
    this.apiErrorText.set(null);

    try {
      await this.authService.resetPassword(this.token, this.model().password);
      this.done.set(true);
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      if (typeof httpError.error?.message === 'string') {
        this.apiErrorText.set(httpError.error.message);
      } else {
        this.apiErrorText.set(this.translate.instant('auth.genericError'));
      }
    } finally {
      this.submitting.set(false);
    }
  }

  goLogin(): void {
    void this.router.navigateByUrl('/login');
  }
}
