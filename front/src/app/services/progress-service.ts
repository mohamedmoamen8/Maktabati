import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, firstValueFrom, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, PaginatedResponse } from '../models/api-response';
import { IProgress } from '../models/iprogress';
import { AuthService } from './auth-service';

const progressBase = `${environment.apiUrl}/books`;

export function myProgressUrl(): string {
  return `${environment.apiUrl}/me/progress`;
}

export function bookProgressUrl(bookId: string): string {
  return `${progressBase}/${bookId}/progress`;
}

export function monthlyReportUrl(month?: string): string {
  const url = `${environment.apiUrl}/me/monthly-report`;
  return month ? `${url}?month=${month}` : url;
}

export function bookIdOf(progress: IProgress | null | undefined): string | null {
  if (!progress) return null;
  const book = progress.book;
  if (!book) return null;
  return typeof book === 'string' ? book : (book._id ?? null);
}

@Service()
export class ProgressService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  getMyProgress(): Observable<PaginatedResponse<IProgress>> {
    if (!this.authService.isLogged()) {
      return of({ success: true, results: 0, total: 0, page: 1, data: [] });
    }
    return this.http.get<PaginatedResponse<IProgress>>(myProgressUrl());
  }

  getProgressForBook(bookId: string): Observable<IProgress | null> {
    if (!this.authService.isLogged()) {
      return of(null);
    }
    return this.http
      .get<ApiResponse<IProgress | null>>(bookProgressUrl(bookId))
      .pipe(map((response) => response.data ?? null));
  }

  async updateProgress(
    bookId: string,
    data: { lastPage: number; isFinished?: boolean; minutes?: number },
  ): Promise<IProgress> {
    const response = await firstValueFrom(
      this.http.put<ApiResponse<IProgress>>(bookProgressUrl(bookId), data),
    );
    return response.data;
  }
}
