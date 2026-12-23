import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Skeleton } from '../../../components/skeleton/skeleton';

@Component({
  selector: 'app-admin-book-form',
  standalone: true,
  imports: [TranslatePipe, Skeleton],
  templateUrl: './admin-book-form.html',
  styleUrl: './admin-book-form.css',
})
export class AdminBookForm {
  readonly skeletonItems = [1, 2, 3];
}
