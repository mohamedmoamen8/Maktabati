import { httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { IUser } from '../../../models/iuser';
import { PaginatedResponse } from '../../../models/api-response';
import { UserService, usersUrl } from '../../../services/user-service';
import { AuthService } from '../../../services/auth-service';
import { ToastService } from '../../../services/toast-service';
import { ConfirmDialog } from '../../../components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [TranslatePipe, ConfirmDialog],
  templateUrl: './admin-users.html',
  styleUrl: './admin-users.css',
})
export class AdminUsers {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  private readonly translate = inject(TranslateService);
  private readonly toastService = inject(ToastService);

  readonly PAGE_SIZE = 10;
  readonly Math = Math;
  readonly page = signal(1);
  readonly total = signal(0);

  readonly usersResource = httpResource<PaginatedResponse<IUser>>(() => ({
    url: usersUrl({ page: this.page(), limit: this.PAGE_SIZE }),
  }));

  readonly users = computed<IUser[]>(() => {
    const res = this.usersResource;
    if (!res.hasValue()) return [];
    return res.value()?.data ?? [];
  });

  readonly isLoading = computed(
    () => this.usersResource.status() === 'loading' && this.users().length === 0,
  );
  readonly hasError = computed(() => !!this.usersResource.error());

  readonly currentUserId = computed(() => this.authService.currentUser()?._id ?? '');
  readonly isOwnRow = (id: string) => id === this.currentUserId();

  readonly changingRoleId = signal<string | null>(null);
  readonly roleSelectOpen = signal<string | null>(null);
  readonly promoteConfirmOpen = signal(false);
  readonly promoteTarget = signal<{ _id: string; name: string } | null>(null);

  readonly trackById = (_: number, item: IUser) => item._id;

  constructor() {
    this.usersResource.reload();
  }

  private readonly totalEffect = effect(() => {
    const response = this.usersResource.hasValue() ? this.usersResource.value() : undefined;
    if (response) this.total.set(response.total);
  });

  onPageChange(page: number): void {
    this.page.set(page);
  }

  onRetry(): void {
    this.usersResource.reload();
  }

  onRoleSelect(user: IUser, value: string): void {
    const role = value === 'admin' ? 'admin' : 'user';
    if (this.isOwnRow(user._id) || user.role === role) {
      this.roleSelectOpen.set(null);
      return;
    }
    const isPromoting = role === 'admin';
    if (isPromoting) {
      this.promoteTarget.set({ _id: user._id, name: user.name });
      this.promoteConfirmOpen.set(true);
      this.roleSelectOpen.set(null);
      return;
    }
    this.changeRole(user._id, role);
  }

  onRoleSelectFromEvent(user: IUser, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.onRoleSelect(user, value);
  }

  confirmPromote(): void {
    const target = this.promoteTarget();
    if (!target) return;
    this.promoteConfirmOpen.set(false);
    this.changeRole(target._id, 'admin');
    this.promoteTarget.set(null);
  }

  private async changeRole(id: string, role: 'user' | 'admin'): Promise<void> {
    this.changingRoleId.set(id);
    try {
      await firstValueFrom(this.userService.updateUserRole(id, role));
      this.toastService.show(
        this.translate.instant('pages.users.roleChanged', { role }),
      );
      this.usersResource.reload();
      this.roleSelectOpen.set(null);
    } catch (error) {
      const httpError = error as { status?: number; error?: { message?: string } };
      if (typeof httpError?.error?.message === 'string') {
        this.toastService.show(httpError.error.message);
      } else {
        this.toastService.show(this.translate.instant('pages.users.roleError'));
      }
    } finally {
      this.changingRoleId.set(null);
    }
  }

  toggleRoleSelect(id: string): void {
    this.roleSelectOpen.set(this.roleSelectOpen() === id ? null : id);
  }

  roleLabel(role: string): string {
    return role === 'admin'
      ? this.translate.instant('pages.users.role.admin')
      : this.translate.instant('pages.users.role.user');
  }
}
