import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

const contentBase = `${environment.apiUrl}/books`;

export interface ContentUploadResult {
  pages: number;
  totalPages: number;
}

@Service()
export class ContentService {
  private readonly http = inject(HttpClient);

  uploadFile(
    bookId: string,
    file: File,
  ): Observable<{ success: boolean; data: ContentUploadResult }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ success: boolean; data: ContentUploadResult }>(
      `${contentBase}/${bookId}/content`,
      formData,
    );
  }

  uploadText(
    bookId: string,
    text: string,
  ): Observable<{ success: boolean; data: ContentUploadResult }> {
    return this.http.post<{ success: boolean; data: ContentUploadResult }>(
      `${contentBase}/${bookId}/content`,
      { text },
    );
  }
}
