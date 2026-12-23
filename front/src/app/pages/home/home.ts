import { Component, computed, inject } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { IBook } from '../../models/ibook';
import { ICategory } from '../../models/icategory';
import { IProgress } from '../../models/iprogress';
import { IReport } from '../../models/ireport';
import { PaginatedResponse } from '../../models/api-response';
import { bookUrl, booksUrl } from '../../services/book-service';
import { categoriesUrl } from '../../services/category-service';
import { myProgressUrl, monthlyReportUrl, bookIdOf } from '../../services/progress-service';
import { recommendationsUrl } from '../../services/recommendation-service';
import { AuthService } from '../../services/auth-service';
import { BookCard } from '../../components/book-card/book-card';
import { CategoryChips } from '../../components/category-chips/category-chips';
import { Skeleton } from '../../components/skeleton/skeleton';
import { BookCover } from '../../components/book-cover/book-cover';

const MOST_READ_LIMIT = 6;

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [TranslatePipe, BookCard, CategoryChips, Skeleton, BookCover],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly isLogged = this.authService.isLogged;

  readonly mostReadBooksResource = httpResource<IBook[]>(
    () => ({ url: booksUrl({ sort: 'mostRead', limit: MOST_READ_LIMIT }) }),
    { parse: (raw: unknown) => (raw as { data?: IBook[] }).data ?? [] },
  );

  readonly recommendedBooksResource = httpResource<IBook[]>(
    () =>
      this.isLogged()
        ? { url: recommendationsUrl(MOST_READ_LIMIT) }
        : { url: booksUrl({ sort: 'mostViewed', limit: MOST_READ_LIMIT }) },
    { parse: (raw: unknown) => (raw as { data?: IBook[] }).data ?? [] },
  );

  readonly categoriesResource = httpResource<ICategory[]>(() => ({ url: categoriesUrl() }), {
    parse: (raw: unknown) => (raw as { data?: ICategory[] }).data ?? [],
  });

  readonly progressResource = httpResource<PaginatedResponse<IProgress>>(() =>
    this.isLogged() ? { url: myProgressUrl() } : undefined,
  );

  readonly continueSource = computed(() => {
    const res = this.progressResource;
    if (!res.hasValue()) return null;
    const response = res.value();
    if (!response) return null;
    const unfinished = (response.data ?? []).filter((progress) => !progress.isFinished);
    if (unfinished.length === 0) return null;
    unfinished.sort((a, b) => new Date(b.lastReadAt).getTime() - new Date(a.lastReadAt).getTime());
    return { bookId: bookIdOf(unfinished[0]), lastPage: unfinished[0].lastPage };
  });

  readonly continueBookResource = httpResource<IBook>(
    () => {
      const source = this.continueSource();
      return source && source.bookId ? { url: bookUrl(source.bookId) } : undefined;
    },
    { parse: (raw: unknown) => (raw as { data: IBook }).data },
  );

  readonly continueBook = computed(() => {
    const res = this.continueBookResource;
    if (!res.hasValue()) return undefined;
    return res.value();
  });
  readonly continueProgress = computed(() => {
    const book = this.continueBook();
    const source = this.continueSource();
    if (!book || !source) return null;
    return { lastPage: source.lastPage, totalPages: book.totalPages ?? 0 };
  });
  readonly continueLoading = computed(() => {
    if (!this.isLogged()) return false;
    if (this.progressResource.error() || this.continueBookResource.error()) return false;
    const progressStatus = this.progressResource.status();
    if (progressStatus === 'loading' || progressStatus === 'reloading') return true;
    if (this.progressResource.value() === undefined) return true;
    if (this.continueSource() && !this.continueBook()) return true;
    const bookStatus = this.continueBookResource.status();
    return bookStatus === 'loading' || bookStatus === 'reloading';
  });
  readonly continueError = computed(
    () =>
      this.isLogged() && (!!this.progressResource.error() || !!this.continueBookResource.error()),
  );

  readonly monthlyReportResource = httpResource<IReport>(
    () => (this.isLogged() ? { url: monthlyReportUrl() } : undefined),
    { parse: (raw: unknown) => (raw as { data: IReport }).data },
  );

  readonly monthlyReport = computed(() => {
    const res = this.monthlyReportResource;
    if (!res.hasValue()) return null;
    const report = res.value();
    if (!report) return null;
    if (report.status === 'in-progress' || report.stats.pagesRead < 30) return null;
    return report;
  });
  readonly monthlyReportLoading = computed(() => this.monthlyReportResource.status() === 'loading');
  readonly monthlyReportError = computed(() => {
    const status = this.monthlyReportResource.statusCode();
    return !!this.monthlyReportResource.error() && status !== 400;
  });

  readonly mostReadBooks = computed(() => {
    const res = this.mostReadBooksResource;
    if (!res.hasValue()) return [];
    return res.value() ?? [];
  });
  readonly recommendedBooks = computed(() => {
    const res = this.recommendedBooksResource;
    if (!res.hasValue()) return [];
    return res.value() ?? [];
  });
  readonly categories = computed(() => {
    const res = this.categoriesResource;
    if (!res.hasValue()) return [];
    return res.value() ?? [];
  });
  readonly mostReadLoading = computed(() => this.mostReadBooksResource.status() === 'loading');
  readonly mostReadError = computed(() => !!this.mostReadBooksResource.error());
  readonly recommendedLoading = computed(
    () => this.recommendedBooksResource.status() === 'loading',
  );
  readonly recommendedError = computed(() => !!this.recommendedBooksResource.error());
  readonly categoriesLoading = computed(() => this.categoriesResource.status() === 'loading');
  readonly categoriesError = computed(() => !!this.categoriesResource.error());

  readonly recommendedTitle = computed(() =>
    this.isLogged() ? 'pages.home.recommendedForYou' : 'pages.home.mostViewed',
  );
  readonly recommendedSubtitle = 'pages.home.recommendedSubtitle';

  readonly skeletonItems: readonly number[] = Array.from({ length: 6 }, (_, i) => i + 1);

  goToCatalog(categoryId: string | null = null): void {
    if (categoryId) {
      this.router.navigate(['/catalog'], { queryParams: { category: categoryId } });
    } else {
      this.router.navigate(['/catalog']);
    }
  }

  goToBook(bookId: string): void {
    this.router.navigate(['/books', bookId]);
  }

  goToReader(bookId: string, page: number): void {
    this.router.navigate(['/read', bookId], { queryParams: { page } });
  }

  goToReport(): void {
    this.router.navigate(['/report']);
  }

  goToLogin(): void {
    void this.router.navigate(['/login']);
  }

  goToSignup(): void {
    void this.router.navigate(['/signup']);
  }

  continueReadingPercent(): number {
    const progress = this.continueProgress();
    if (!progress || progress.totalPages <= 0) return 0;
    return Math.min(100, Math.round((progress.lastPage / progress.totalPages) * 100));
  }

  loadContinueReadingRetry(): void {
    this.progressResource.reload();
    this.continueBookResource.reload();
  }

  loadCategoriesRetry(): void {
    this.categoriesResource.reload();
  }

  loadMostReadRetry(): void {
    this.mostReadBooksResource.reload();
  }

  loadRecommendedRetry(): void {
    this.recommendedBooksResource.reload();
  }

  loadMonthlyReportRetry(): void {
    this.monthlyReportResource.reload();
  }
}
