import { Component, computed, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

export interface CategoryChip {
  _id: string;
  name: string;
}

@Component({
  selector: 'app-category-chips',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './category-chips.html',
  styleUrl: './category-chips.css',
})
export class CategoryChips {
  readonly categories = input<CategoryChip[]>([]);
  readonly selectedId = input<string | null>(null);
  readonly selected = output<string | null>();

  private readonly panelOpen = signal(false);
  private readonly MAX_VISIBLE = 12;

  readonly selectedCategory = computed(() => {
    const id = this.selectedId();
    if (!id) return null;
    return this.categories().find((c) => c._id === id) ?? null;
  });

  readonly visibleCategories = computed(() => {
    if (this.selectedId()) return [];
    return this.categories().slice(0, this.MAX_VISIBLE);
  });

  readonly hasMore = computed(() => !this.selectedId() && this.categories().length > this.MAX_VISIBLE);
  readonly isAllSelected = computed(() => this.selectedId() === null);
  readonly isPanelOpen = this.panelOpen.asReadonly();

  select(categoryId: string | null): void {
    this.panelOpen.set(false);
    this.selected.emit(categoryId);
  }

  togglePanel(): void {
    this.panelOpen.set(!this.panelOpen());
  }

  closePanel(): void {
    this.panelOpen.set(false);
  }

  clearSelection(): void {
    this.panelOpen.set(false);
    this.selected.emit(null);
  }
}
