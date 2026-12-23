import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth-service';
import { ApiResponse } from '../models/api-response';
import { IBook } from '../models/ibook';

export function recommendationsUrl(limit = 6): string {
  return `${environment.apiUrl}/me/recommendations?limit=${limit}`;
}

@Service()
export class RecommendationService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  getRecommendations(limit = 6): Observable<IBook[]> {
    if (!this.authService.isLogged()) {
      return of([]);
    }
    return this.http
      .get<ApiResponse<IBook[]>>(recommendationsUrl(limit))
      .pipe(map((response) => response.data));
  }
}
