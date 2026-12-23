import { Component, computed, effect, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { IBook } from '../../models/ibook';
import { IProgress } from '../../models/iprogress';
import { IHistory } from '../../models/ihistory';
import { PaginatedResponse } from '../../models/api-response';
import { myProgressUrl } from '../../services/progress-service';
import { myHistoryUrl } from '../../services/reading-history-service';
import { AuthService } from '../../services/auth-service';
import { LanguageService } from '../../services/language-service';
import { BookCard } from '../../components/book-card/book-card';
import { Skeleton } from '../../components/skeleton/skeleton';
import { bookIdOf } from '../../services/progress-service';

const PROGRESS_PAGE_SIZE = 10;
const HISTORY_PAGE_SIZE = 20;

type LibraryTab = 'inProgress' | 'finished' | 'history';

interface ProgressWithBook {
  progress: IProgress;
  book: IBook;
}

@Component({
  selector: 'app-my-library',
  standalone: true,
  imports: [TranslatePipe, BookCard, Skeleton],
  templateUrl: './my-library.html',
  styleUrl: './my-library.css',
})
export class MyLibrary {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly languageService = inject(LanguageService);

  readonly isLogged = this.authService.isLogged;
  readonly activeTab = signal<LibraryTab>('inProgress');

  readonly inProgressPage = signal(1);
  readonly inProgressItems = signal<ProgressWithBook[]>([]);
  readonly inProgressLoadedPage = signal(0);
  readonly inProgressTotal = signal(0);
  readonly inProgressLoading = signal(true);
  readonly inProgressError = signal(false);
  readonly inProgressHasMore = signal(false);
  readonly inProgressResource = httpResource<PaginatedResponse<IProgress>>(() =>
    this.isLogged()
      ? {
          url: myProgressUrl(),
          params: { page: this.inProgressPage(), limit: PROGRESS_PAGE_SIZE },
        }
      : undefined,
  );

  readonly finishedPage = signal(1);
  readonly finishedItems = signal<ProgressWithBook[]>([]);
  readonly finishedLoadedPage = signal(0);
  readonly finishedTotal = signal(0);
  readonly finishedLoading = signal(true);
  readonly finishedError = signal(false);
  readonly finishedHasMore = signal(false);
  readonly finishedResource = httpResource<PaginatedResponse<IProgress>>(() =>
    this.isLogged()
      ? {
          url: myProgressUrl(),
          params: { page: this.finishedPage(), limit: PROGRESS_PAGE_SIZE },
        }
      : undefined,
  );

  readonly historyPage = signal(1);
  readonly historyItems = signal<IHistory[]>([]);
  readonly historyLoadedPage = signal(0);
  readonly historyTotal = signal(0);
  readonly historyLoading = signal(true);
  readonly historyError = signal(false);
  readonly historyHasMore = signal(false);
  readonly historyResource = httpResource<PaginatedResponse<IHistory>>(() =>
    this.isLogged() ? { url: myHistoryUrl(this.historyPage(), HISTORY_PAGE_SIZE) } : undefined,
  );

  readonly historyGroups = computed(() => this.groupByDay(this.historyItems()));

  readonly skeletonItems: readonly number[] = Array.from({ length: 6 }, (_, i) => i + 1);

  readonly bookIdOf = bookIdOf;

  private readonly inProgressEffect = effect(() => {
    const response = this.inProgressResource.value();
    const status = this.inProgressResource.status();
    if (status === 'error') {
      this.inProgressError.set(true);
      this.inProgressLoading.set(false);
      return;
    }
    if (status !== 'resolved' || !response) return;
    this.applyProgress(response, 'inProgress');
  });

  private readonly finishedEffect = effect(() => {
    const response = this.finishedResource.value();
    const status = this.finishedResource.status();
    if (status === 'error') {
      this.finishedError.set(true);
      this.finishedLoading.set(false);
      return;
    }
    if (status !== 'resolved' || !response) return;
    this.applyProgress(response, 'finished');
  });

  private readonly historyEffect = effect(() => {
    const response = this.historyResource.value();
    const status = this.historyResource.status();
    if (status === 'error') {
      this.historyError.set(true);
      this.historyLoading.set(false);
      return;
    }
    if (status !== 'resolved' || !response) return;
    this.applyHistory(response);
  });

  setTab(tab: LibraryTab): void {
    this.activeTab.set(tab);
  }

  pagesReadText(pages: number): string {
    return this.languageService.pluralize(pages, 'pages.myLibrary.history.pagesRead', { pages });
  }

  minutesReadText(minutes: number): string {
    return this.languageService.pluralize(minutes, 'pages.myLibrary.history.minutesRead', {
      minutes,
    });
  }

  loadMore(): void {
    const tab = this.activeTab();
    if (tab === 'inProgress') {
      if (this.inProgressLoading() || !this.inProgressHasMore()) return;
      this.inProgressLoading.set(true);
      this.inProgressPage.update((page) => page + 1);
    } else if (tab === 'finished') {
      if (this.finishedLoading() || !this.finishedHasMore()) return;
      this.finishedLoading.set(true);
      this.finishedPage.update((page) => page + 1);
    } else {
      if (this.historyLoading() || !this.historyHasMore()) return;
      this.historyLoading.set(true);
      this.historyPage.update((page) => page + 1);
    }
  }

  retry(): void {
    const tab = this.activeTab();
    if (tab === 'inProgress') {
      this.inProgressError.set(false);
      this.inProgressLoading.set(true);
      this.inProgressItems.set([]);
      this.inProgressLoadedPage.set(0);
      this.inProgressPage.set(1);
      this.inProgressResource.reload();
    } else if (tab === 'finished') {
      this.finishedError.set(false);
      this.finishedLoading.set(true);
      this.finishedItems.set([]);
      this.finishedLoadedPage.set(0);
      this.finishedPage.set(1);
      this.finishedResource.reload();
    } else {
      this.historyError.set(false);
      this.historyLoading.set(true);
      this.historyItems.set([]);
      this.historyLoadedPage.set(0);
      this.historyPage.set(1);
      this.historyResource.reload();
    }
  }

  goToBook(bookId: string): void {
    this.router.navigate(['/books', bookId]);
  }

  goToReader(bookId: string | null, page: number): void {
    if (!bookId) return;
    this.router.navigate(['/read', bookId], { queryParams: { page } });
  }

  getProgressPercent(item: ProgressWithBook): number {
    if (!item.book?.totalPages || item.book.totalPages <= 0) return 0;
    return Math.min(100, Math.round((item.progress.lastPage / item.book.totalPages) * 100));
  }

  readonly activeItems = computed(() => {
    const tab = this.activeTab();
    if (tab === 'inProgress') return this.inProgressItems();
    if (tab === 'finished') return this.finishedItems();
    return [];
  });

  readonly activeLoading = computed(() => {
    const tab = this.activeTab();
    if (tab === 'inProgress') return this.inProgressLoading();
    if (tab === 'finished') return this.finishedLoading();
    return this.historyLoading();
  });

  readonly activeError = computed(() => {
    const tab = this.activeTab();
    if (tab === 'inProgress') return this.inProgressError();
    if (tab === 'finished') return this.finishedError();
    return this.historyError();
  });

  readonly activeHasMore = computed(() => {
    const tab = this.activeTab();
    if (tab === 'inProgress') return this.inProgressHasMore();
    if (tab === 'finished') return this.finishedHasMore();
    return this.historyHasMore();
  });

  private applyProgress(
    response: PaginatedResponse<IProgress>,
    target: 'inProgress' | 'finished',
  ): void {
    const page = response.page;
    const loadedPage =
      target === 'inProgress' ? this.inProgressLoadedPage() : this.finishedLoadedPage();
    if (page === loadedPage) return;

    const mapped = this.mapProgress(response.data, target);
    const current = target === 'inProgress' ? this.inProgressItems() : this.finishedItems();
    const items = page > loadedPage ? dedupeByProgressId([...current, ...mapped]) : mapped;

    if (target === 'inProgress') {
      this.inProgressItems.set(items);
      this.inProgressLoadedPage.set(page);
      this.inProgressTotal.set(response.total);
      this.inProgressHasMore.set(
        page * PROGRESS_PAGE_SIZE < response.total && response.data.length === PROGRESS_PAGE_SIZE,
      );
      this.inProgressLoading.set(false);
    } else {
      this.finishedItems.set(items);
      this.finishedLoadedPage.set(page);
      this.finishedTotal.set(response.total);
      this.finishedHasMore.set(
        page * PROGRESS_PAGE_SIZE < response.total && response.data.length === PROGRESS_PAGE_SIZE,
      );
      this.finishedLoading.set(false);
    }
  }

  private applyHistory(response: PaginatedResponse<IHistory>): void {
    const page = response.page;
    if (page === this.historyLoadedPage()) return;
    const current = this.historyItems();
    const items =
      page > this.historyLoadedPage() ? dedupeById([...current, ...response.data]) : response.data;
    this.historyItems.set(items);
    this.historyLoadedPage.set(page);
    this.historyTotal.set(response.total);
    this.historyHasMore.set(
      page * HISTORY_PAGE_SIZE < response.total && response.data.length === HISTORY_PAGE_SIZE,
    );
    this.historyLoading.set(false);
  }

  private mapProgress(items: IProgress[], target: 'inProgress' | 'finished'): ProgressWithBook[] {
    return items
      .filter((item) => (target === 'inProgress' ? !item.isFinished : item.isFinished))
      .map((item) => {
        const bookId = bookIdOf(item);
        const book = item.book as IBook | null;
        if (!bookId || !book || typeof book !== 'object' || !book._id) return null;
        return { progress: item, book: book as IBook };
      })
      .filter((item): item is ProgressWithBook => item !== null);
  }

  private groupByDay(items: IHistory[]): Array<{ date: string; items: IHistory[] }> {
    const groups = new Map<string, IHistory[]>();
    for (const item of items) {
      const day = item.date.split('T')[0];
      if (!groups.has(day)) {
        groups.set(day, []);
      }
      groups.get(day)!.push(item);
    }
    return Array.from(groups.entries()).map(([date, items]) => ({ date, items }));
  }
}

function dedupeByProgressId(items: ProgressWithBook[]): ProgressWithBook[] {
  const seen = new Set<string>();
  const result: ProgressWithBook[] = [];
  for (const item of items) {
    if (seen.has(item.progress._id)) continue;
    seen.add(item.progress._id);
    result.push(item);
  }
  return result;
}

function dedupeById(items: IHistory[]): IHistory[] {
  const seen = new Set<string>();
  const result: IHistory[] = [];
  for (const item of items) {
    if (seen.has(item._id)) continue;
    seen.add(item._id);
    result.push(item);
  }
  return result;
}
