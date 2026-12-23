import { Component, computed } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AdminStats, AdminStatsResponse } from './admin-dashboard.models';
import { StatsCard } from './stats-card/stats-card';
import { MostReadBooks } from './most-read-books/most-read-books';
import { Skeleton } from '../../../components/skeleton/skeleton';
import { BooksTable } from '../../../components/books-table/books-table';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink, TranslatePipe, StatsCard, MostReadBooks, Skeleton, BooksTable],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard {
  readonly statsResource = httpResource<AdminStatsResponse>(() => ({
    url: `${environment.apiUrl}/admin/stats`,
  }));

  readonly stats = computed(() => this.statsResource.value()?.data);
  readonly isLoading = computed(() => this.statsResource.status() === 'loading' && !this.stats());
  readonly hasError = computed(() => !!this.statsResource.error());

  readonly mostRead = computed(
    () => this.stats()?.mostRead?.map((b, i) => ({ ...b, rank: i + 1 })) ?? [],
  );

  reload(): void {
    this.statsResource.reload();
  }
}
