import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ICategory } from '../models/icategory';
import { PaginatedResponse } from '../models/api-response';

const categoriesBase = `${environment.apiUrl}/categories`;

export function categoriesUrl(limit = 100): string {
  return `${categoriesBase}?limit=${limit}`;
}

@Service()
export class CategoriesService {
  private readonly http = inject(HttpClient);

  getCategories(limit = 100): Observable<PaginatedResponse<ICategory>> {
    return this.http.get<PaginatedResponse<ICategory>>(`${categoriesBase}?limit=${limit}`);
  }

  createCategory(name: string): Observable<{ success: boolean; data: ICategory }> {
    return this.http.post<{ success: boolean; data: ICategory }>(categoriesBase, { name });
  }

  updateCategory(id: string, name: string): Observable<{ success: boolean; data: ICategory }> {
    return this.http.put<{ success: boolean; data: ICategory }>(`${categoriesBase}/${id}`, {
      name,
    });
  }

  deleteCategory(id: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${categoriesBase}/${id}`);
  }
}
