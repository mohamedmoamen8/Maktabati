import { Component, inject, input, signal } from '@angular/core';
import { LanguageService } from '../../services/language-service';

@Component({
  selector: 'app-book-cover',
  standalone: true,
  templateUrl: './book-cover.html',
  styleUrl: './book-cover.css',
})
export class BookCover {
  readonly languageService = inject(LanguageService);

  readonly coverUrl = input<string | undefined>(undefined);
  readonly title = input.required<string>();
  readonly width = input<number | null>(null);
  readonly radius = input<string>('10px');
  readonly variant = input<string | null>(null);

  readonly coverError = signal(false);
}
