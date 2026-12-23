import { Component, computed, inject } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { IReport } from '../../models/ireport';
import { AuthService } from '../../services/auth-service';
import { monthlyReportUrl } from '../../services/progress-service';
import { BookCard } from '../../components/book-card/book-card';
import { Skeleton } from '../../components/skeleton/skeleton';

const MAX_MONTHS = 12;

function currentMonth(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

@Component({
  selector: 'app-report',
  standalone: true,
  imports: [TranslatePipe, BookCard, Skeleton],
  templateUrl: './report.html',
  styleUrl: './report.css',
})
export class Report {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly availableMonths = computed(() => {
    const months: string[] = [];
    const now = new Date();
    for (let i = 0; i < MAX_MONTHS; i++) {
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const year = date.getUTCFullYear();
      const month = String(date.getUTCMonth() + 1).padStart(2, '0');
      months.push(`${year}-${month}`);
    }
    return months;
  });

  readonly month = computed(() => this.queryParams().get('month') || currentMonth());

  readonly reportResource = httpResource<IReport>(
    () =>
      this.authService.isLogged()
        ? {
            url: monthlyReportUrl(this.month()),
          }
        : undefined,
    { parse: (raw: unknown) => (raw as { data: IReport }).data },
  );

  readonly report = computed(() => {
    const res = this.reportResource;
    if (!res.hasValue()) return undefined;
    return res.value();
  });
  readonly isLoading = computed(
    () => this.reportResource.status() === 'loading' && this.report() === undefined,
  );
  readonly isReportError = computed(
    () => !!this.reportResource.error() && this.reportResource.statusCode() !== 400,
  );
  readonly isInProgress = computed(() => {
    const report = this.report();
    return !!report && report.status === 'in-progress';
  });
  readonly isNotEnoughData = computed(() => {
    const report = this.report();
    return !!report && report.status !== 'in-progress' && report.stats.pagesRead < 30;
  });
  readonly isUnlock = computed(
    () => this.reportResource.statusCode() === 400 || this.isInProgress() || this.isNotEnoughData(),
  );
  readonly unlockMessage = computed(() =>
    this.isInProgress() ? 'pages.report.inProgress' : 'pages.report.unlock',
  );

  readonly skeletonItems: readonly number[] = Array.from({ length: 6 }, (_, i) => i + 1);

  readonly matchedAuthorSafe = computed(() => {
    const report = this.report();
    return (
      report?.matchedAuthor ?? {
        author: { _id: '', name: '', slug: '', bio: '', imageUrl: '' },
        similarity: 0,
      }
    );
  });

  onMonthSelect(event: Event): void {
    const month = (event.target as HTMLSelectElement).value;
    if (month === this.month()) return;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { month },
      queryParamsHandling: 'merge',
    });
  }

  reloadReport(): void {
    this.reportResource.reload();
  }

  goToBook(bookId: string): void {
    this.router.navigate(['/books', bookId]);
  }

  getCategoryPercent(weight: number): number {
    return Math.round(weight * 100);
  }

  getSimilarityPercent(similarity: number): number {
    return Math.round(similarity * 100);
  }

  getInitials(name: string): string {
    return name
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  }
}
