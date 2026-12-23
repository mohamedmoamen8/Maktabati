import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Skeleton } from '../../../components/skeleton/skeleton';

@Component({
  selector: 'app-admin-books',
  standalone: true,
  imports: [TranslatePipe, Skeleton],
  templateUrl: './admin-books.html',
  styleUrl: './admin-books.css',
})
export class AdminBooks {
  readonly skeletonItems = [1, 2, 3, 4, 5, 6];
}
