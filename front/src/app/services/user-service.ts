import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { IUser } from '../models/iuser';
import { PaginatedResponse } from '../models/api-response';

const usersBase = `${environment.apiUrl}/users`;

export function usersUrl(query: { page?: number; limit?: number } = {}): string {
  let params = new HttpParams();
  if (query.page !== undefined) {
    params = params.set('page', String(query.page));
  }
  if (query.limit !== undefined) {
    params = params.set('limit', String(query.limit));
  }
  const queryString = params.toString();
  return queryString ? `${usersBase}?${queryString}` : usersBase;
}

@Service()
export class UserService {
  private readonly http = inject(HttpClient);

  getUsers(
    query: { page?: number; limit?: number } = {},
  ): Observable<PaginatedResponse<IUser>> {
    return this.http.get<PaginatedResponse<IUser>>(usersUrl(query));
  }

  updateUserRole(
    id: string,
    role: 'user' | 'admin',
  ): Observable<{ success: boolean; data: IUser }> {
    return this.http.patch<{ success: boolean; data: IUser }>(
      `${usersBase}/${id}/role`,
      { role },
    );
  }
}
