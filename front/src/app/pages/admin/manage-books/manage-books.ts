import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged, firstValueFrom } from 'rxjs';
import { GutendexService, GutendexBookWithStatus } from '../../../services/gutendex-service';
import { ToastService } from '../../../services/toast-service';
import { BooksTable } from '../../../components/books-table/books-table';
import { BookCover } from '../../../components/book-cover/book-cover';

@Component({
  selector: 'app-manage-books',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, BooksTable, BookCover],
  templateUrl: './manage-books.html',
  styleUrl: './manage-books.css',
})
export class ManageBooks {
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);
  private readonly toastService = inject(ToastService);
  private readonly gutendexService = inject(GutendexService);

  private readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly importOpen = signal(false);
  readonly importSearchControl = new FormControl('');
  readonly importResults = signal<GutendexBookWithStatus[]>([]);
  readonly importingId = signal<number | null>(null);
  readonly importError = signal<string | null>(null);

  private readonly importQuery = computed(() => this.queryParams().get('import'));

  constructor() {
    effect(() => {
      if (this.importQuery() === 'open' && !this.importOpen()) {
        this.importOpen.set(true);
      }
    });
  }

  toggleImport(): void {
    this.importOpen.set(!this.importOpen());
    if (this.importOpen()) {
      this.importResults.set([]);
      this.importError.set(null);
      this.importSearchControl.setValue('');
    }
  }

  private readonly importSearch = toSignal(
    this.importSearchControl.valueChanges.pipe(debounceTime(400), distinctUntilChanged()),
    { initialValue: '' },
  );

  private readonly importSearchEffect = effect(async () => {
    const query = (this.importSearch() ?? '').trim();
    if (query.length < 2 || !this.importOpen()) {
      return;
    }
    this.importError.set(null);
    try {
      const response = await firstValueFrom(this.gutendexService.search(query));
      this.importResults.set(response.data);
    } catch (error) {
      this.importResults.set([]);
      this.importError.set(
        typeof (error as { message?: string })?.message === 'string'
          ? (error as { message: string }).message
          : this.translate.instant('pages.importGutendex.searchError'),
      );
    }
  });

  async onImportBook(gutendexId: number): Promise<void> {
    this.importingId.set(gutendexId);
    this.importError.set(null);
    try {
      const response = await firstValueFrom(this.gutendexService.import(String(gutendexId)));
      if (response.skipped) {
        this.importError.set(this.translate.instant('pages.importGutendex.alreadyImported'));
      } else if (response.data?._id) {
        this.toastService.show(
          this.translate.instant('pages.importGutendex.imported', {
            title: response.data.title,
          }),
        );
        this.importResults.set(
          this.importResults().map((b) =>
            b.id === gutendexId ? { ...b, alreadyImported: true } : b,
          ),
        );
      }
    } catch (error) {
      this.importError.set(
        typeof (error as { message?: string })?.message === 'string'
          ? (error as { message: string }).message
          : this.translate.instant('pages.importGutendex.importError'),
      );
    } finally {
      this.importingId.set(null);
    }
  }
}
