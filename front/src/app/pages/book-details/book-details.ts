import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { Router } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { IBook } from '../../models/ibook';
import { IProgress } from '../../models/iprogress';
import { bookUrl, BooksService } from '../../services/book-service';
import { bookProgressUrl } from '../../services/progress-service';
import { LanguageService } from '../../services/language-service';
import { AuthService } from '../../services/auth-service';
import { BookCover } from '../../components/book-cover/book-cover';
import { ConfirmDialog } from '../../components/confirm-dialog/confirm-dialog';
import { ToastService } from '../../services/toast-service';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-book-details',
  standalone: true,
  imports: [TranslatePipe, BookCover, ConfirmDialog, RouterLink],
  templateUrl: './book-details.html',
  styleUrl: './book-details.css',
})
export class BookDetails {
  private readonly booksService = inject(BooksService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
  private readonly translate = inject(TranslateService);
  private readonly languageService = inject(LanguageService);
  private readonly toastService = inject(ToastService);

  readonly id = input.required<string>();

  readonly bookResource = httpResource<IBook>(() => ({ url: bookUrl(this.id()) }), {
    parse: (raw: unknown) => (raw as { data: IBook }).data,
  });

  readonly progressResource = httpResource<IProgress | null>(
    () => (this.authService.isLogged() ? { url: bookProgressUrl(this.id()) } : undefined),
    { parse: (raw: unknown) => (raw as { data: IProgress | null }).data ?? null },
  );

  readonly book = computed(() => {
    const res = this.bookResource;
    if (!res.hasValue()) return undefined;
    return res.value();
  });
  readonly isAdmin = computed(() => this.authService.isAdmin());
  readonly progress = computed(() => {
    const res = this.progressResource;
    if (!res.hasValue()) return null;
    return res.value() ?? null;
  });
  readonly isLoading = computed(
    () => this.bookResource.status() === 'loading' && this.book() === undefined,
  );
  readonly hasError = computed(() => !!this.bookResource.error());
  readonly isNotFound = computed(() => this.hasError() && this.bookResource.statusCode() === 404);

  readonly viewedBookId = signal<string | null>(null);
  readonly skipViewOnRetry = signal(false);

  readonly deleteTarget = signal<{ _id: string; title: string } | null>(null);
  readonly confirmOpen = signal(false);
  readonly deletingId = signal(false);

  readonly coverStyle = computed(() => {
    const book = this.book();
    if (!book) return {};
    const color = book.themeColor ?? '#7a4b2a';
    return {
      background: `linear-gradient(135deg, ${color} 0%, ${color}dd 50%, transparent 100%)`,
    };
  });

  readonly progressButtonLabel = computed(() => {
    const book = this.book();
    const progress = this.progress();
    // If book has no content (totalPages = 0), show "No content yet" (muted)
    if (book && (book.totalPages ?? 0) === 0) {
      return this.translate.instant('pages.bookDetails.noContentYet');
    }
    if (!progress) return this.translate.instant('pages.bookDetails.startReading');
    if (progress.isFinished) return this.translate.instant('pages.bookDetails.readAgain');
    return this.translate.instant('pages.bookDetails.continueFromPage', {
      page: progress.lastPage,
    });
  });

  readonly progressButtonAction = computed(() => {
    const book = this.book();
    const progress = this.progress();
    // If book has no content, return null to disable
    if (book && (book.totalPages ?? 0) === 0) {
      return null;
    }
    if (!book) return null;
    if (!progress) return { page: 1 };
    if (progress.isFinished) return { page: 1 };
    return { page: progress.lastPage };
  });

  private readonly titleEffect = effect(() => {
    const book = this.book();
    this.languageService.lang();
    if (book) this.updateTitle(book.title);
  });

  private readonly viewEffect = effect(() => {
    const id = this.id();
    const book = this.book();
    if (!book) return;
    if (this.skipViewOnRetry()) {
      this.skipViewOnRetry.set(false);
      return;
    }
    if (this.viewedBookId() === id) return;
    this.viewedBookId.set(id);
    this.booksService.incrementView(book._id).catch(() => undefined);
  });

  private updateTitle(bookTitle: string): void {
    if (this.languageService.lang() === 'ar') {
      this.titleService.setTitle(`${bookTitle} | مكتبتي`);
    } else {
      this.titleService.setTitle(`${bookTitle} | MAKTABATI`);
    }
  }

  onRetry(): void {
    this.skipViewOnRetry.set(true);
    this.bookResource.reload();
  }

  onStartReading(): void {
    const book = this.book();
    const action = this.progressButtonAction();
    if (book && action) {
      this.router.navigate(['/read', book._id], { queryParams: { page: action.page } });
    }
  }

  onCategoryClick(categoryId: string): void {
    this.router.navigate(['/catalog'], { queryParams: { category: categoryId } });
  }

  onEditBook(): void {
    const book = this.book();
    if (book) this.router.navigate(['/admin/books', book._id, 'edit']);
  }

  openDeleteBook(book: IBook): void {
    this.deleteTarget.set({ _id: book._id, title: book.title });
    this.confirmOpen.set(true);
  }

  async onConfirmDeleteBook(): Promise<void> {
    const target = this.deleteTarget();
    if (!target) return;
    this.deletingId.set(true);
    try {
      await firstValueFrom(this.booksService.deleteBook(target._id));
      this.toastService.show(
        this.translate.instant('pages.manageBooks.deleted', { title: target.title }),
      );
      this.router.navigate(['/catalog']);
    } catch (error) {
      const httpError = error as { status?: number; error?: { message?: string } };
      const message =
        typeof httpError?.error?.message === 'string'
          ? httpError.error.message
          : this.translate.instant('pages.manageBooks.deleteError');
      this.toastService.show(message);
    } finally {
      this.deletingId.set(false);
      this.deleteTarget.set(null);
      this.confirmOpen.set(false);
    }
  }
}
