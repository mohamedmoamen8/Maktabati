import { httpResource } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { IAuthor } from '../../../models/iauthor';
import { AuthorService, authorsUrl } from '../../../services/author-service';
import { ToastService } from '../../../services/toast-service';
import { ConfirmDialog } from '../../../components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-admin-authors',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, ConfirmDialog],
  templateUrl: './admin-authors.html',
  styleUrl: './admin-authors.css',
})
export class AdminAuthors {
  private readonly authorService = inject(AuthorService);
  private readonly translate = inject(TranslateService);
  private readonly toastService = inject(ToastService);

  readonly authorsResource = httpResource<{
    success: boolean;
    data: IAuthor[];
  }>(() => ({ url: authorsUrl({ limit: 100 }) }));

  readonly authors = computed<IAuthor[]>(() => {
    const res = this.authorsResource;
    if (!res.hasValue()) return [];
    return res.value()?.data ?? [];
  });

  readonly isLoading = computed(
    () => this.authorsResource.status() === 'loading' && this.authors().length === 0,
  );
  readonly hasError = computed(() => !!this.authorsResource.error());

  readonly addControl = new FormControl('');
  readonly editingId = signal<string | null>(null);
  readonly editControls = new Map<string, FormControl>();
  readonly deletingId = signal<string | null>(null);
  readonly deleteTarget = signal<{ _id: string; name: string } | null>(null);
  readonly confirmOpen = signal(false);
  readonly savingId = signal<string | null>(null);

  readonly trackById = (_: number, item: IAuthor) => item._id;

  constructor() {
    this.authorsResource.reload();
  }

  loadAuthors(): void {
    this.authorsResource.reload();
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
      this.onAddAuthor();
    }
  }

  async onAddAuthor(): Promise<void> {
    const name = this.addControl.value?.trim();
    if (!name) return;
    this.addControl.setValue('');
    try {
      await firstValueFrom(this.authorService.createAuthor(name));
      this.toastService.show(
        this.translate.instant('pages.authors.added', { name }),
      );
      this.loadAuthors();
    } catch (error) {
      this.handleError(error as { status?: number; error?: { message?: string } }, 'authors.addError');
    }
  }

  onEditStart(id: string): void {
    this.editingId.set(id);
    const author = this.authors().find((a) => a._id === id);
    const control = this.getEditControl(id);
    control.setValue(author?.name ?? '');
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
      await firstValueFrom(this.authorService.updateAuthor(id, name));
      this.editingId.set(null);
      this.toastService.show(
        this.translate.instant('pages.authors.updated', { name }),
      );
      this.loadAuthors();
    } catch (error) {
      this.handleError(error as { status?: number; error?: { message?: string } }, 'authors.updateError');
    } finally {
      this.savingId.set(null);
    }
  }

  openDelete(author: IAuthor): void {
    this.deleteTarget.set({ _id: author._id, name: author.name });
    this.confirmOpen.set(true);
  }

  async onConfirmDelete(): Promise<void> {
    const target = this.deleteTarget();
    if (!target) return;
    this.deletingId.set(target._id);
    try {
      await firstValueFrom(this.authorService.deleteAuthor(target._id));
      this.toastService.show(
        this.translate.instant('pages.authors.deleted', { name: target.name }),
      );
      this.loadAuthors();
    } catch (error) {
      this.handleError(error as { status?: number; error?: { message?: string } }, 'authors.deleteError');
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
    this.loadAuthors();
  }
}
