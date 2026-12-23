import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

const gutendexBase = `${environment.apiUrl}/admin/gutendex`;

export interface GutendexBook {
  id: number;
  title: string;
  author: string;
  language: string;
  coverUrl?: string;
}

export interface ImportResult {
  skipped: boolean;
  externalId?: string;
  data?: {
    _id: string;
    title: string;
    author: string;
    coverUrl?: string;
  };
}

export interface GutendexBookWithStatus extends GutendexBook {
  alreadyImported?: boolean;
}

@Service()
export class GutendexService {
  private readonly http = inject(HttpClient);

  search(
    query: string,
  ): Observable<{ success: boolean; results: number; data: GutendexBook[] }> {
    return this.http.get<{ success: boolean; results: number; data: GutendexBook[] }>(
      `${gutendexBase}/search`,
      { params: { q: query } },
    );
  }

  import(
    gutendexId: string,
  ): Observable<ImportResult & { success: boolean }> {
    return this.http.post<ImportResult & { success: boolean }>(
      `${gutendexBase}/import`,
      { gutendexId },
    );
  }
}
