import { Injectable, signal } from '@angular/core';

export interface ToastItem {
  id: number;
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private nextId = 1;

  readonly toasts = signal<ToastItem[]>([]);

  show(message: string): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, message }]);
    setTimeout(() => this.dismiss(id), 4000);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((toast) => toast.id !== id));
  }
}
