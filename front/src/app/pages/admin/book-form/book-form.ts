import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import {
  FormField,
  form,
  minLength,
  pattern,
  required,
} from '@angular/forms/signals';
import type { FieldTree } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { IBook } from '../../../models/ibook';
import { IAuthor } from '../../../models/iauthor';
import { ICategory } from '../../../models/icategory';
import { ApiResponse } from '../../../models/api-response';
import { bookUrl } from '../../../services/book-service';
import { BooksService } from '../../../services/book-service';
import { AuthorService } from '../../../services/author-service';
import { authorsUrl } from '../../../services/author-service';
import { categoriesUrl } from '../../../services/category-service';
import { LanguageService } from '../../../services/language-service';
import { ToastService } from '../../../services/toast-service';
import { BookCover } from '../../../components/book-cover/book-cover';
import { Skeleton } from '../../../components/skeleton/skeleton';
import { ConfirmDialog } from '../../../components/confirm-dialog/confirm-dialog';
import { ContentService } from '../../../services/content-service';

interface BookFormModel {
  title: string;
  authorId: string;
  authorNewName: string;
  categories: string[];
  language: string;
  description: string;
  themeColor: string;
  subjects: string;
}

const THEME_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const MAX_CONTENT_SIZE = 5 * 1024 * 1024;

@Component({
  selector: 'app-book-form',
  standalone: true,
  imports: [FormField, TranslatePipe, BookCover, Skeleton, ConfirmDialog],
  templateUrl: './book-form.html',
  styleUrl: './book-form.css',
})
export class BookForm {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);
  private readonly languageService = inject(LanguageService);
  private readonly toastService = inject(ToastService);
  private readonly booksService = inject(BooksService);
  private readonly authorService = inject(AuthorService);
  private readonly contentService = inject(ContentService);

  readonly id = input<string | null>(null);
  readonly isEdit = computed(() => !!this.id());

  readonly authorsResource = httpResource<{ data: IAuthor[] }>(() => ({
    url: authorsUrl(),
  }));
  readonly categoriesResource = httpResource<{ data: ICategory[] }>(() => ({
    url: categoriesUrl(),
  }));

  readonly authors = computed(() =>
    this.authorsResource.hasValue() ? (this.authorsResource.value()?.data ?? []) : [],
  );
  readonly authorsError = computed(() => !!this.authorsResource.error());
  readonly categories = computed(() =>
    this.categoriesResource.hasValue() ? (this.categoriesResource.value()?.data ?? []) : [],
  );
  readonly categoriesError = computed(() => !!this.categoriesResource.error());

  readonly bookResource = httpResource<ApiResponse<IBook>>(() => {
    const id = this.id();
    return id ? { url: bookUrl(id) } : undefined;
  });

  readonly book = computed(() => {
    const res = this.bookResource;
    if (!res.hasValue()) return undefined;
    return res.value()?.data;
  });
  readonly isLoading = computed(
    () => this.bookResource.status() === 'loading' && this.book() === undefined,
  );
  readonly hasError = computed(() => !!this.bookResource.error());
  readonly isNotFound = computed(() => this.hasError() && this.bookResource.statusCode() === 404);

  readonly defaultModel: BookFormModel = {
    title: '',
    authorId: '',
    authorNewName: '',
    categories: [],
    language: 'ar',
    description: '',
    themeColor: '#7a4b2a',
    subjects: '',
  };

  readonly model = signal<BookFormModel>({ ...this.defaultModel });
  readonly form = form(this.model, (book) => {
    required(book.title);
    minLength(book.title, 2);
    required(book.language);
    pattern(book.themeColor, THEME_COLOR_REGEX);
    required(book.categories);
  });

  readonly coverFile = signal<File | null>(null);
  readonly coverPreview = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly apiErrorKey = signal<string | null>(null);
  readonly apiErrorText = signal<string | null>(null);
  readonly dirty = signal(false);

  readonly activeTab = signal<'info' | 'content'>('info');
  readonly contentFile = signal<File | null>(null);
  readonly contentText = signal('');
  readonly contentMode = signal<'file' | 'text'>('file');
  readonly uploadingContent = signal(false);
  readonly contentResult = signal<{ pages: number; totalPages: number } | null>(null);
  readonly replaceConfirmOpen = signal(false);
  readonly replaceTarget = signal<string | null>(null);

  readonly languageOptions = [
    { value: 'ar', label: 'pages.bookForm.language.ar' },
    { value: 'en', label: 'pages.bookForm.language.en' },
  ];

  readonly selValue = (event: Event): string =>
    (event.target as HTMLSelectElement).value;
  readonly txtValue = (event: Event): string =>
    (event.target as HTMLInputElement).value;
  readonly taValue = (event: Event): string =>
    (event.target as HTMLTextAreaElement).value;

  constructor() {
    effect(() => {
      const book = this.book();
      if (book && !this.submitted()) {
        this.model.set({
          title: book.title,
          authorId: '',
          authorNewName: (book.author as { name?: string })?.name ?? '',
          categories: (book.categories as { _id?: string }[]).map((c) => c._id ?? ''),
          language: book.language ?? 'ar',
          description: book.description ?? '',
          themeColor: book.themeColor ?? '#7a4b2a',
          subjects: (book.subjects ?? []).join(', '),
        });
        this.coverPreview.set(book.coverUrl ?? null);
        this.coverFile.set(null);
        this.contentResult.set({
          pages: book.totalPages ?? 0,
          totalPages: book.totalPages ?? 0,
        });
      }
    });

    effect(() => {
      this.dirty.set(
        JSON.stringify(this.model()) !== JSON.stringify(this.defaultModel) || !!this.coverFile(),
      );
    });

    effect(() => {
      if (this.dirty()) {
        window.addEventListener('beforeunload', this.onBeforeUnload);
      } else {
        window.removeEventListener('beforeunload', this.onBeforeUnload);
      }
    });
  }

  readonly titleField = () => this.form.title;
  readonly languageField = () => this.form.language;
  readonly themeColorField = () => this.form.themeColor;
  readonly categoriesField = () => this.form.categories;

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
        const e = error as unknown as { minLength: number };
        return this.translate.instant('auth.errors.minlength', { min: e.minLength });
      }
      case 'pattern':
        return this.translate.instant('pages.bookForm.errors.themeColor');
      default:
        return this.translate.instant('auth.errors.required');
    }
  }

  onAuthorSelect(id: string): void {
    this.model.update((m) => ({ ...m, authorId: id, authorNewName: '' }));
  }

  onAuthorNewName(value: string): void {
    this.model.update((m) => ({ ...m, authorNewName: value, authorId: '' }));
  }

  onToggleCategory(id: string): void {
    this.model.update((m) => {
      const next = m.categories.includes(id)
        ? m.categories.filter((c) => c !== id)
        : [...m.categories, id];
      return { ...m, categories: next };
    });
  }

  onLanguageChange(value: string): void {
    this.model.update((m) => ({ ...m, language: value }));
  }

  onThemeColorChange(value: string): void {
    this.model.update((m) => ({ ...m, themeColor: value }));
  }

  onSubjectsChange(value: string): void {
    this.model.update((m) => ({ ...m, subjects: value }));
  }

  onDescriptionChange(value: string): void {
    this.model.update((m) => ({ ...m, description: value }));
  }

  onTitleChange(value: string): void {
    this.model.update((m) => ({ ...m, title: value }));
  }

  onCoverPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      this.apiErrorKey.set(null);
      this.apiErrorText.set(this.translate.instant('pages.bookForm.errors.coverType'));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.apiErrorKey.set(null);
      this.apiErrorText.set(this.translate.instant('pages.bookForm.errors.coverSize'));
      return;
    }
    this.apiErrorKey.set(null);
    this.apiErrorText.set(null);
    this.coverFile.set(file);
    const reader = new FileReader();
    reader.onload = () => this.coverPreview.set(reader.result as string);
    reader.readAsDataURL(file);
    input.value = '';
  }

  private onBeforeUnload = (event: BeforeUnloadEvent): void => {
    if (!this.dirty()) return;
    event.preventDefault();
    event.returnValue = '';
  };

  canDeactivate(): boolean {
    return !this.dirty();
  }

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();

    if (this.form().invalid()) {
      this.submitted.set(true);
      return;
    }

    const authorId = this.model().authorId;
    const authorNewName = this.model().authorNewName.trim();
    if (!authorId && !authorNewName) {
      this.apiErrorKey.set(null);
      this.apiErrorText.set(this.translate.instant('pages.bookForm.errors.authorRequired'));
      return;
    }

    const finalAuthor = authorId || authorNewName;

    this.submitting.set(true);
    this.submitted.set(true);
    this.apiErrorKey.set(null);
    this.apiErrorText.set(null);

    const formData = new FormData();
    formData.append('title', this.model().title);
    formData.append('author', finalAuthor);
    this.model().categories.forEach((c) => formData.append('categories', c));
    formData.append('language', this.model().language);
    formData.append('description', this.model().description);
    formData.append('themeColor', this.model().themeColor);
    formData.append('subjects', this.model().subjects);
    const file = this.coverFile();
    if (file) {
      formData.append('image', file, file.name);
    }

    try {
      let savedId: string | null = null;
      if (this.isEdit()) {
        savedId = this.id();
        await firstValueFrom(this.booksService.updateBook(this.id()!, formData));
      } else {
        const response = await firstValueFrom(this.booksService.createBook(formData));
        savedId = (response as ApiResponse<IBook>).data?._id ?? null;
      }
      this.toastService.show(
        this.translate.instant(this.isEdit() ? 'pages.bookForm.saved' : 'pages.bookForm.created'),
      );
      if (savedId) {
        this.router.navigate(['/admin/books', savedId, 'edit']);
      } else {
        this.router.navigate(['/admin/books']);
      }
    } catch (error) {
      const httpError = error as {
        status?: number;
        error?: { message?: string };
      };
      if (httpError.status === 409) {
        this.apiErrorKey.set('pages.bookForm.errors.duplicateSlug');
      } else if (typeof httpError?.error?.message === 'string') {
        this.apiErrorText.set(httpError.error.message);
      } else {
        this.apiErrorKey.set('auth.genericError');
      }
    } finally {
      this.submitting.set(false);
    }
  }

  onRetry(): void {
    this.bookResource.reload();
  }

  onRetryAuthors(): void {
    this.authorsResource.reload();
  }

  onRetryCategories(): void {
    this.categoriesResource.reload();
  }

  // ---- Content tab ----
  onContentFilePick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (!file) return;
    if (!/^text\/plain$/i.test(file.type) && !file.name.toLowerCase().endsWith('.txt')) {
      this.apiErrorKey.set(null);
      this.apiErrorText.set(this.translate.instant('pages.bookContent.errors.notTxt'));
      return;
    }
    if (file.size > MAX_CONTENT_SIZE) {
      this.apiErrorKey.set(null);
      this.apiErrorText.set(this.translate.instant('pages.bookContent.errors.sizeExceeded'));
      return;
    }
    this.apiErrorKey.set(null);
    this.apiErrorText.set(null);
    this.contentFile.set(file);
    input.value = '';
  }

  onContentTextChange(value: string): void {
    this.contentText.set(value);
    this.contentFile.set(null);
  }

  onContentModeChange(mode: 'file' | 'text'): void {
    this.contentMode.set(mode);
    this.apiErrorKey.set(null);
    this.apiErrorText.set(null);
  }

  openReplaceConfirm(): void {
    this.replaceTarget.set(this.id() ?? null);
    this.replaceConfirmOpen.set(true);
  }

  async onConfirmReplace(): Promise<void> {
    const bookId = this.replaceTarget();
    if (!bookId) return;
    this.uploadingContent.set(true);
    this.replaceConfirmOpen.set(false);
    this.replaceTarget.set(null);
    this.apiErrorKey.set(null);
    this.apiErrorText.set(null);

    try {
      if (this.contentMode() === 'file' && this.contentFile()) {
        const response = await firstValueFrom(
          this.contentService.uploadFile(bookId, this.contentFile()!),
        );
        this.contentResult.set(response.data);
        this.toastService.show(
          this.translate.instant('pages.bookContent.replaced', {
            pages: response.data.totalPages,
          }),
        );
      } else if (this.contentMode() === 'text' && this.contentText().trim()) {
        const response = await firstValueFrom(
          this.contentService.uploadText(bookId, this.contentText()),
        );
        this.contentResult.set(response.data);
        this.toastService.show(
          this.translate.instant('pages.bookContent.replaced', {
            pages: response.data.totalPages,
          }),
        );
      } else {
        this.apiErrorText.set(this.translate.instant('pages.bookContent.errors.noContent'));
      }
    } catch (error) {
      const httpError = error as { status?: number; error?: { message?: string } };
      if (typeof httpError?.error?.message === 'string') {
        this.apiErrorText.set(httpError.error.message);
      } else {
        this.apiErrorText.set(this.translate.instant('pages.bookContent.errors.uploadFailed'));
      }
    } finally {
      this.uploadingContent.set(false);
    }
  }

  onOpenReader(): void {
    const bookId = this.id();
    if (bookId) this.router.navigate(['/read', bookId]);
  }

  onCancel(): void {
    void this.router.navigate(['/admin/books']);
  }
}
