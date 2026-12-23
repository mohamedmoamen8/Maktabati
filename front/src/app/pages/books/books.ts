import { httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { IBook } from '../../models/ibook';
import { ICategory } from '../../models/icategory';
import { PaginatedResponse } from '../../models/api-response';
import { BookSort, booksUrl } from '../../services/book-service';
import { categoriesUrl } from '../../services/category-service';
import { LanguageService } from '../../services/language-service';
import { BookCard } from '../../components/book-card/book-card';
import { CategoryChips } from '../../components/category-chips/category-chips';
import { Skeleton } from '../../components/skeleton/skeleton';
import { AuthService } from '../../services/auth-service';

const PAGE_SIZE = 12;
const DEFAULT_SORT: BookSort = 'newest';

interface CatalogFilters {
  search: string;
  category: string;
  sort: BookSort;
}

interface BookRequest {
  filters: CatalogFilters;
  page: number;
  items: IBook[];
  error: boolean;
}

function isBookSort(value: string | null): value is BookSort {
  return value === 'mostRead' || value === 'mostViewed' || value === 'newest';
}

function isSameFilters(left: CatalogFilters, right: CatalogFilters): boolean {
  return (
    left.search === right.search && left.category === right.category && left.sort === right.sort
  );
}

function dedupeBooks(books: IBook[]): IBook[] {
  const seen = new Set<string>();
  const result: IBook[] = [];
  for (const book of books) {
    if (seen.has(book._id)) continue;
    seen.add(book._id);
    result.push(book);
  }
  return result;
}

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, BookCard, CategoryChips, Skeleton],
  templateUrl: './books.html',
  styleUrl: './books.css',
})
export class Books {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);
  private readonly languageService = inject(LanguageService);
  private readonly authService = inject(AuthService);

  readonly isAdmin = computed(() => this.authService.isAdmin());

  readonly searchControl = new FormControl('');
  readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly filters = computed<CatalogFilters>(() => {
    const params = this.queryParams();
    const search = (params.get('search') ?? '').trim();
    const category = params.get('category') ?? '';
    const sortParam = params.get('sort');
    const sort: BookSort = isBookSort(sortParam) ? sortParam : DEFAULT_SORT;
    return { search, category, sort };
  });

  readonly filterKey = computed(() => {
    const filters = this.filters();
    return `${filters.search}|${filters.category}|${filters.sort}`;
  });

  private readonly initialPage = (() => {
    const page = parseInt(this.route.snapshot.queryParamMap.get('page') ?? '', 10);
    return Number.isInteger(page) && page > 0 ? page : 1;
  })();

  readonly page = signal(1);
  readonly restoreTarget = signal(this.initialPage > 1 ? this.initialPage : 1);
  private lastFilterKey = this.filterKey();
  readonly total = signal(0);
  readonly loadedPage = signal(0);

  readonly resultsCountLabel = computed(() => {
    const count = this.total();
    return this.languageService.pluralize(count, 'pages.catalog.resultsCount', { count });
  });

  readonly booksResource = httpResource<PaginatedResponse<IBook>>(() => ({
    url: booksUrl({ ...this.filters(), page: this.page(), limit: PAGE_SIZE }),
  }));

  readonly books = linkedSignal<BookRequest, IBook[]>({
    source: () => ({
      filters: this.filters(),
      page: this.page(),
      items: this.booksResource.hasValue() ? this.booksResource.value()?.data : [],
      error: !!this.booksResource.error(),
    }),
    computation: (request, previous) => {
      const sameFiltersSet = !!previous && isSameFilters(previous.source.filters, request.filters);
      if (!sameFiltersSet) return dedupeBooks(request.items);
      if (!previous) return dedupeBooks(request.items);
      if (request.error && request.page === previous.source.page) return previous.value;
      if (request.page === previous.source.page) {
        const start = (request.page - 1) * PAGE_SIZE;
        const before = previous.value.slice(0, start);
        const after = previous.value.slice(start + PAGE_SIZE);
        return dedupeBooks([...before, ...request.items, ...after]);
      }
      if (request.page > previous.source.page) {
        return dedupeBooks([...previous.value, ...request.items]);
      }
      return dedupeBooks([...previous.value, ...request.items]).slice(0, request.page * PAGE_SIZE);
    },
  });

  readonly categoriesResource = httpResource<PaginatedResponse<ICategory>>(() => ({
    url: categoriesUrl(),
  }));

  readonly categories = computed(() => {
    const res = this.categoriesResource;
    if (!res.hasValue()) return [];
    return res.value()?.data ?? [];
  });

  readonly selectedCategory = computed(() => this.filters().category);
  readonly selectedSort = computed(() => this.filters().sort);
  readonly hasMore = computed(() => this.books().length < this.total());
  readonly isLoading = computed(
    () => this.booksResource.status() === 'loading' && this.books().length === 0,
  );
  readonly isLoadingMore = computed(
    () =>
      (this.booksResource.status() === 'loading' || this.booksResource.status() === 'reloading') &&
      this.page() > this.loadedPage(),
  );
  readonly hasError = computed(() => !!this.booksResource.error());

  readonly skeletonItems: readonly number[] = Array.from({ length: 8 }, (_, index) => index + 1);

  private readonly totalEffect = effect(() => {
    const response = this.booksResource.hasValue() ? this.booksResource.value() : undefined;
    if (response) this.total.set(response.total);
  });

  private readonly loadedPageEffect = effect(() => {
    const response = this.booksResource.hasValue() ? this.booksResource.value() : undefined;
    if (response) this.loadedPage.set(this.page());
  });

  private readonly filtersEffect = effect(() => {
    const key = this.filterKey();
    if (key === this.lastFilterKey) return;
    this.lastFilterKey = key;
    this.page.set(1);
    this.restoreTarget.set(1);
    this.total.set(0);
  });

  private readonly restoreEffect = effect(() => {
    if (!this.booksResource.hasValue()) return;
    const target = this.restoreTarget();
    if (target > 0 && this.page() < target) {
      this.page.update((value) => value + 1);
    } else if (target > 0 && this.page() === target) {
      this.restoreTarget.set(0);
    }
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
    this.navigateCatalog({ search: value || null, page: null });
  });

  private readonly urlSearchEffect = effect(() => {
    const search = this.filters().search;
    if (search !== this.searchControl.value && search !== this.lastNavigatedSearch) {
      this.searchControl.setValue(search, { emitEvent: false });
    }
  });

  onCategorySelect(categoryId: string | null): void {
    if (categoryId === this.selectedCategory()) return;
    this.navigateCatalog({ category: categoryId || null, page: null });
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (!isBookSort(value) || value === this.selectedSort()) return;
    this.navigateCatalog({ sort: value, page: null });
  }

  onLoadMore(): void {
    if (this.isLoadingMore() || this.hasError()) return;
    const next = this.page() + 1;
    this.page.set(next);
    this.navigateCatalog({ page: next });
  }

  onRetry(): void {
    this.booksResource.reload();
  }

  onAddBook(): void {
    this.router.navigate(['/admin/books/new']);
  }

  private navigateCatalog(patch: {
    search?: string | null;
    category?: string | null;
    sort?: BookSort | null;
    page?: number | null;
  }): void {
    const filters = this.filters();
    const queryParams: Record<string, string | number | null> = {
      search: patch.search !== undefined ? patch.search : filters.search || null,
      category: patch.category !== undefined ? patch.category : filters.category || null,
      sort: patch.sort !== undefined ? patch.sort : filters.sort,
      page: patch.page !== undefined ? patch.page : null,
    };
    this.router.navigate([], { relativeTo: this.route, queryParams });
  }
}
