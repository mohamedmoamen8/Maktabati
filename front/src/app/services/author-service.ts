import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { IAuthor } from '../models/iauthor';
import { PaginatedResponse } from '../models/api-response';

const authorsBase = `${environment.apiUrl}/authors`;

export function authorsUrl(query: { search?: string; page?: number; limit?: number } = {}): string {
  let params = new HttpParams();
  if (query.search) {
    params = params.set('search', query.search);
  }
  if (query.page !== undefined) {
    params = params.set('page', query.page);
  }
  if (query.limit !== undefined) {
    params = params.set('limit', query.limit);
  }
  const queryString = params.toString();
  return queryString ? `${authorsBase}?${queryString}` : authorsBase;
}

@Service()
export class AuthorService {
  private readonly http = inject(HttpClient);

  getAuthors(
    query: { search?: string; page?: number; limit?: number } = {},
  ): Observable<PaginatedResponse<IAuthor>> {
    return this.http.get<PaginatedResponse<IAuthor>>(authorsUrl(query));
  }

  createAuthor(name: string): Observable<{ success: boolean; data: IAuthor }> {
    return this.http.post<{ success: boolean; data: IAuthor }>(authorsBase, { name });
  }

  updateAuthor(id: string, name: string): Observable<{ success: boolean; data: IAuthor }> {
    return this.http.put<{ success: boolean; data: IAuthor }>(`${authorsBase}/${id}`, {
      name,
    });
  }

  deleteAuthor(id: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${authorsBase}/${id}`);
  }
}
