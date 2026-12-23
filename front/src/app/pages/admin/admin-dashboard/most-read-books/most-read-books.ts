import { Component, input, computed } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { MostReadBook } from '../admin-dashboard.models';
import { BookCover } from '../../../../components/book-cover/book-cover';

@Component({
  selector: 'app-most-read-books',
  standalone: true,
  imports: [TranslatePipe, BookCover],
  templateUrl: './most-read-books.html',
  styleUrl: './most-read-books.css',
})
export class MostReadBooks {
  readonly books = input.required<readonly (MostReadBook & { rank: number })[]>();

  readonly hasBooks = computed(() => this.books().length > 0);
}
