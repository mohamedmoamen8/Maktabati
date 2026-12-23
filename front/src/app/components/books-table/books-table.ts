import { httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged, firstValueFrom } from 'rxjs';
import { IBook } from '../../models/ibook';
import { ICategory } from '../../models/icategory';
import { PaginatedResponse } from '../../models/api-response';
import { BookSort, BooksService, booksUrl } from '../../services/book-service';
import { categoriesUrl } from '../../services/category-service';
import { ToastService } from '../../services/toast-service';
import { BookCover } from '../book-cover/book-cover';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { Skeleton } from '../skeleton/skeleton';

const DEFAULT_SORT: BookSort = 'newest';

interface BookRow {
  _id: string;
  title: string;
  author: { name: string };
  language?: string;
  totalPages?: number;
  readsCount?: number;
  viewsCount?: number;
  coverUrl?: string;
}

interface TableFilters {
  search: string;
  category: string;
  language: string;
  noContent: boolean;
  sort: BookSort;
}

function isBookSort(value: string | null): value is BookSort {
  return value === 'mostRead' || value === 'mostViewed' || value === 'newest';
}

@Component({
  selector: 'app-books-table',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, BookCover, Skeleton, ConfirmDialog],
  templateUrl: './books-table.html',
  styleUrl: './books-table.css',
})
export class BooksTable {
  readonly pageSize = input(10);

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);
  private readonly toastService = inject(ToastService);
  private readonly booksService = inject(BooksService);

  readonly searchControl = new FormControl('');
  readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly filters = computed<TableFilters>(() => {
    const params = this.queryParams();
    const sortParam = params.get('sort');
    return {
      search: (params.get('search') ?? '').trim(),
      category: params.get('category') ?? '',
      language: params.get('language') ?? '',
      noContent: params.get('content') === 'missing',
      sort: isBookSort(sortParam) ? sortParam : DEFAULT_SORT,
    };
  });

  readonly filterKey = computed(() => {
    const filters = this.filters();
    return `${filters.search}|${filters.category}|${filters.language}|${filters.noContent}|${filters.sort}`;
  });

  private readonly initialPage = (() => {
    const page = parseInt(this.route.snapshot.queryParamMap.get('page') ?? '', 10);
    return Number.isInteger(page) && page > 0 ? page : 1;
  })();

  readonly page = signal(this.initialPage);
  private lastFilterKey = this.filterKey();
  readonly total = signal(0);

  readonly booksResource = httpResource<PaginatedResponse<IBook>>(() => ({
    url: booksUrl({
      search: this.filters().search || undefined,
      category: this.filters().category || undefined,
      language: this.filters().language || undefined,
      content: this.filters().noContent ? 'missing' : undefined,
      sort: this.filters().sort,
      page: this.page(),
      limit: this.pageSize(),
      includeEmpty: true,
    }),
  }));

  readonly categoriesResource = httpResource<PaginatedResponse<ICategory>>(() => ({
    url: categoriesUrl(),
  }));

  readonly books = computed<BookRow[]>(() => {
    const res = this.booksResource;
    if (!res.hasValue()) return [];
    return (res.value()?.data ?? []).map((b) => ({
      _id: b._id,
      title: b.title,
      author: { name: (b.author as { name?: string })?.name ?? '' },
      language: b.language,
      totalPages: b.totalPages,
      readsCount: b.readsCount,
      viewsCount: b.viewsCount,
      coverUrl: b.coverUrl,
    }));
  });

  readonly categories = computed<ICategory[]>(() => {
    const res = this.categoriesResource;
    if (!res.hasValue()) return [];
    return res.value()?.data ?? [];
  });

  readonly isLoading = computed(
    () => this.booksResource.status() === 'loading' && this.books().length === 0,
  );
  readonly hasError = computed(() => !!this.booksResource.error());

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));

  readonly skeletonItems: readonly number[] = Array.from({ length: 6 }, (_, i) => i + 1);

  readonly deletingId = signal<string | null>(null);
  readonly deleteTarget = signal<{ _id: string; title: string } | null>(null);
  readonly confirmOpen = signal(false);

  private readonly totalEffect = effect(() => {
    const response = this.booksResource.hasValue() ? this.booksResource.value() : undefined;
    if (response) this.total.set(response.total);
  });

  private readonly filtersEffect = effect(() => {
    const key = this.filterKey();
    if (key === this.lastFilterKey) return;
    this.lastFilterKey = key;
    this.page.set(1);
    this.total.set(0);
  });

  private readonly search = toSignal(
    this.searchControl.valueChanges.pipe(debounceTime(400), distinctUntilChanged()),
    { initialValue: '' },
  );

  private searchStarted = false;
  private lastNavigatedSearch = '';

  private readonly searchEffect = effect(() => {
    const value = (this.search() ?? '').trim();
    const current = this.filters().search;
    if (!this.searchStarted) {
      this.searchStarted = true;
      this.lastNavigatedSearch = current;
      if (this.searchControl.value !== current) {
        this.searchControl.setValue(current, { emitEvent: false });
      }
      return;
    }
    if (value === current) {
      this.lastNavigatedSearch = current;
      return;
    }
    this.lastNavigatedSearch = value;
    this.navigateTable({ search: value || null, page: null });
  });

  private readonly urlSearchEffect = effect(() => {
    const search = this.filters().search;
    if (search !== this.searchControl.value && search !== this.lastNavigatedSearch) {
      this.searchControl.setValue(search, { emitEvent: false });
    }
  });

  onLanguageChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === this.filters().language) return;
    this.navigateTable({ language: value || null, page: null });
  }

  onCategoryChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === this.filters().category) return;
    this.navigateTable({ category: value || null, page: null });
  }

  onNoContentChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked === this.filters().noContent) return;
    this.navigateTable({ content: checked ? 'missing' : null, page: null });
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (!isBookSort(value) || value === this.filters().sort) return;
    this.navigateTable({ sort: value, page: null });
  }

  onPageChange(page: number): void {
    this.page.set(page);
    this.navigateTable({ page });
  }

  onRetry(): void {
    this.booksResource.reload();
  }

  openDelete(book: BookRow): void {
    this.deleteTarget.set({ _id: book._id, title: book.title });
    this.confirmOpen.set(true);
  }

  async onConfirmDelete(): Promise<void> {
    const target = this.deleteTarget();
    if (!target) return;
    this.deletingId.set(target._id);
    try {
      await firstValueFrom(this.booksService.deleteBook(target._id));
      this.toastService.show(
        this.translate.instant('pages.manageBooks.deleted', { title: target.title }),
      );
      this.booksResource.reload();
      this.ensurePageValid();
    } catch (error) {
      const httpError = error as { status?: number; error?: { message?: string } };
      const message =
        typeof httpError?.error?.message === 'string'
          ? httpError.error.message
          : this.translate.instant('pages.manageBooks.deleteError');
      this.toastService.show(message);
    } finally {
      this.deletingId.set(null);
      this.deleteTarget.set(null);
      this.confirmOpen.set(false);
    }
  }

  private ensurePageValid(): void {
    if (this.total() > 0 && this.page() * this.pageSize() > this.total()) {
      this.page.set(Math.max(1, Math.ceil(this.total() / this.pageSize())));
    }
  }

  private navigateTable(patch: {
    search?: string | null;
    category?: string | null;
    language?: string | null;
    content?: string | null;
    sort?: BookSort | null;
    page?: number | null;
  }): void {
    const filters = this.filters();
    const queryParams: Record<string, string | number | null> = {
      search: patch.search !== undefined ? patch.search : filters.search || null,
      category: patch.category !== undefined ? patch.category : filters.category || null,
      language: patch.language !== undefined ? patch.language : filters.language || null,
      content: patch.content !== undefined ? patch.content : filters.noContent ? 'missing' : null,
      sort: patch.sort !== undefined ? patch.sort : filters.sort,
      page: patch.page !== undefined ? patch.page : null,
    };
    this.router.navigate([], { relativeTo: this.route, queryParams });
  }
}
