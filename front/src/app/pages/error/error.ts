import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  imports: [RouterLink, TranslatePipe],
  selector: 'app-error',
  styleUrl: './error.css',
  templateUrl: './error.html',
})
export class ErrorPage {}
