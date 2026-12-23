import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, firstValueFrom, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/api-response';
import { IPage } from '../models/ipage';
import { IProgress } from '../models/iprogress';
import { bookProgressUrl } from './progress-service';

const booksBase = `${environment.apiUrl}/books`;

export function bookPageUrl(bookId: string, pageNumber: number): string {
  return `${booksBase}/${bookId}/pages/${pageNumber}`;
}

@Service()
export class ReaderService {
  private readonly http = inject(HttpClient);

  getPage(bookId: string, pageNumber: number): Observable<IPage> {
    return this.http
      .get<ApiResponse<IPage>>(bookPageUrl(bookId, pageNumber))
      .pipe(map((response) => response.data));
  }

  async saveProgress(
    bookId: string,
    data: { lastPage: number; isFinished?: boolean; minutes?: number },
  ): Promise<IProgress> {
    const response = await firstValueFrom(
      this.http.put<ApiResponse<IProgress>>(bookProgressUrl(bookId), data),
    );
    return response.data;
  }

  getProgressForBook(bookId: string): Observable<IProgress | null> {
    return this.http
      .get<ApiResponse<IProgress>>(bookProgressUrl(bookId))
      .pipe(map((response) => response.data ?? null));
  }
}
