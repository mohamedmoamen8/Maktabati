import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { IBook } from '../../models/ibook';
import { AuthService } from '../../services/auth-service';
import { BookCover } from '../book-cover/book-cover';

const COVER_VARIANTS: Record<string, string> = {
  1: '#7a4b2a',
  2: '#2f6b5b',
  3: '#8a3a6a',
  4: '#4a5a7a',
  5: '#a54a3a',
  6: '#6a7a3a',
};

function coverVariant(book: IBook): string | null {
  const theme = book.themeColor;
  if (typeof theme === 'string' && theme.startsWith('#')) {
    const match = Object.entries(COVER_VARIANTS).find(
      ([, hex]) => hex.toLowerCase() === theme.toLowerCase(),
    );
    if (match) return match[0];
  }
  let hash = 0;
  for (let i = 0; i < book._id.length; i++) {
    hash = (hash << 5) - hash + book._id.charCodeAt(i);
    hash |= 0;
  }
  const idx = (((hash % 6) + 6) % 6) + 1;
  return String(idx);
}

@Component({
  selector: 'app-book-card',
  standalone: true,
  imports: [RouterLink, TranslatePipe, BookCover],
  templateUrl: './book-card.html',
  styleUrl: './book-card.css',
})
export class BookCard {
  readonly book = input.required<IBook>();
  readonly rank = input<number | undefined>(undefined);
  readonly variant = computed(() => coverVariant(this.book()));
  readonly editLink = computed(() => ['/admin/books', this.book()._id, 'edit']);

  private readonly authService = inject(AuthService);
  readonly isAdmin = computed(() => this.authService.isAdmin());
}
