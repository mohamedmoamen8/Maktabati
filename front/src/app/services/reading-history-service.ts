import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth-service';
import { PaginatedResponse } from '../models/api-response';
import { IHistory } from '../models/ihistory';

export function myHistoryUrl(page = 1, limit = 100): string {
  const params = new HttpParams().set('page', page).set('limit', limit);
  return `${environment.apiUrl}/me/history?${params.toString()}`;
}

@Service()
export class ReadingHistoryService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  getMyHistory(page = 1, limit = 100): Observable<PaginatedResponse<IHistory>> {
    if (!this.authService.isLogged()) {
      return of({ success: true, results: 0, total: 0, page: 1, data: [] });
    }
    return this.http.get<PaginatedResponse<IHistory>>(myHistoryUrl(page, limit));
  }
}
