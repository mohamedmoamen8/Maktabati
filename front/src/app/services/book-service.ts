import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, PaginatedResponse } from '../models/api-response';
import { IBook } from '../models/ibook';

export type BookSort = 'mostRead' | 'mostViewed' | 'newest';

export interface BooksQuery {
  search?: string;
  category?: string;
  language?: string;
  content?: 'all' | 'missing';
  sort?: BookSort;
  page?: number;
  limit?: number;
  includeEmpty?: boolean;
}

const booksBase = `${environment.apiUrl}/books`;

export function booksUrl(query: BooksQuery = {}): string {
  let params = new HttpParams();
  if (query.search) {
    params = params.set('search', query.search);
  }
  if (query.category) {
    params = params.set('category', query.category);
  }
  if (query.language) {
    params = params.set('language', query.language);
  }
  if (query.content) {
    params = params.set('content', query.content);
  }
  if (query.sort) {
    params = params.set('sort', query.sort);
  }
  if (query.page !== undefined) {
    params = params.set('page', query.page);
  }
  if (query.limit !== undefined) {
    params = params.set('limit', query.limit);
  }
  if (query.includeEmpty) {
    params = params.set('includeEmpty', 'true');
  }
  const queryString = params.toString();
  return queryString ? `${booksBase}?${queryString}` : booksBase;
}

export function bookUrl(id: string): string {
  return `${booksBase}/${id}`;
}

export function bookViewUrl(id: string): string {
  return `${booksBase}/${id}/view`;
}

@Service()
export class BooksService {
  private readonly http = inject(HttpClient);

  getBooks(query: BooksQuery = {}): Observable<PaginatedResponse<IBook>> {
    return this.http.get<PaginatedResponse<IBook>>(booksUrl(query));
  }

  getBookById(id: string): Observable<ApiResponse<IBook>> {
    return this.http.get<ApiResponse<IBook>>(bookUrl(id));
  }

  deleteBook(id: string): Observable<unknown> {
    return this.http.delete(bookUrl(id));
  }

  createBook(formData: FormData): Observable<ApiResponse<IBook>> {
    return this.http.post<ApiResponse<IBook>>(booksBase, formData);
  }

  updateBook(id: string, formData: FormData): Observable<ApiResponse<IBook>> {
    return this.http.patch<ApiResponse<IBook>>(`${booksBase}/${id}`, formData);
  }

  async incrementView(id: string): Promise<{ success: boolean }> {
    return firstValueFrom(this.http.post<{ success: boolean }>(bookViewUrl(id), {}));
  }
}
