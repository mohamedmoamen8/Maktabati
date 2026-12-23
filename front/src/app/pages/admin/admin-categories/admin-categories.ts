import { httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { ICategory } from '../../../models/icategory';
import { CategoriesService, categoriesUrl } from '../../../services/category-service';
import { ToastService } from '../../../services/toast-service';
import { ConfirmDialog } from '../../../components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, ConfirmDialog],
  templateUrl: './admin-categories.html',
  styleUrl: './admin-categories.css',
})
export class AdminCategories {
  private readonly categoriesService = inject(CategoriesService);
  private readonly translate = inject(TranslateService);
  private readonly toastService = inject(ToastService);

  readonly categoriesResource = httpResource<{
    success: boolean;
    data: ICategory[];
  }>(() => ({ url: categoriesUrl(100) }));

  readonly categories = computed<ICategory[]>(() => {
    const res = this.categoriesResource;
    if (!res.hasValue()) return [];
    return res.value()?.data ?? [];
  });

  readonly isLoading = computed(
    () => this.categoriesResource.status() === 'loading' && this.categories().length === 0,
  );
  readonly hasError = computed(() => !!this.categoriesResource.error());

  readonly addControl = new FormControl('');
  readonly editingId = signal<string | null>(null);
  readonly editControls = new Map<string, FormControl>();
  readonly deletingId = signal<string | null>(null);
  readonly deleteTarget = signal<{ _id: string; name: string } | null>(null);
  readonly confirmOpen = signal(false);
  readonly savingId = signal<string | null>(null);

  readonly trackById = (_: number, item: ICategory) => item._id;

  constructor() {
    this.categoriesResource.reload();
  }

  loadCategories(): void {
    this.categoriesResource.reload();
  }

  getEditControl(id: string): FormControl {
    let control = this.editControls.get(id);
    if (!control) {
      control = new FormControl('');
      this.editControls.set(id, control);
    }
    return control;
  }

  onAddKeyDown(event: Event): void {
    if ((event as KeyboardEvent).key === 'Enter') {
      this.onAddCategory();
    }
  }

  async onAddCategory(): Promise<void> {
    const name = this.addControl.value?.trim();
    if (!name) return;
    this.addControl.setValue('');
    try {
      await firstValueFrom(this.categoriesService.createCategory(name));
      this.toastService.show(
        this.translate.instant('pages.categories.added', { name }),
      );
      this.loadCategories();
    } catch (error) {
      this.handleError(error as { status?: number; error?: { message?: string } }, 'categories.addError');
    }
  }

  onEditStart(id: string): void {
    this.editingId.set(id);
    const category = this.categories().find((c) => c._id === id);
    const control = this.getEditControl(id);
    control.setValue(category?.name ?? '');
  }

  onEditCancel(id: string): void {
    this.editingId.set(null);
  }

  async onEditSave(id: string): Promise<void> {
    const control = this.getEditControl(id);
    const name = control.value?.trim();
    if (!name) return;
    this.savingId.set(id);
    try {
      await firstValueFrom(this.categoriesService.updateCategory(id, name));
      this.editingId.set(null);
      this.toastService.show(
        this.translate.instant('pages.categories.updated', { name }),
      );
      this.loadCategories();
    } catch (error) {
      this.handleError(error as { status?: number; error?: { message?: string } }, 'categories.updateError');
    } finally {
      this.savingId.set(null);
    }
  }

  openDelete(category: ICategory): void {
    this.deleteTarget.set({ _id: category._id, name: category.name });
    this.confirmOpen.set(true);
  }

  async onConfirmDelete(): Promise<void> {
    const target = this.deleteTarget();
    if (!target) return;
    this.deletingId.set(target._id);
    try {
      await firstValueFrom(this.categoriesService.deleteCategory(target._id));
      this.toastService.show(
        this.translate.instant('pages.categories.deleted', { name: target.name }),
      );
      this.loadCategories();
    } catch (error) {
      this.handleError(error as { status?: number; error?: { message?: string } }, 'categories.deleteError');
    } finally {
      this.deletingId.set(null);
      this.deleteTarget.set(null);
      this.confirmOpen.set(false);
    }
  }

  private handleError(
    httpError: { status?: number; error?: { message?: string } },
    defaultKey: string,
  ): void {
    if (httpError.status === 409) {
      const msg = typeof httpError?.error?.message === 'string' ? httpError.error.message : '';
      this.toastService.show(msg);
    } else if (typeof httpError?.error?.message === 'string') {
      this.toastService.show(httpError.error.message);
    } else {
      this.toastService.show(this.translate.instant(defaultKey));
    }
  }

  onRetry(): void {
    this.loadCategories();
  }
}
