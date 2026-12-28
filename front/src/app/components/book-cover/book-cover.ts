import { Component, computed, inject, input, signal } from '@angular/core';
import { LanguageService } from '../../services/language-service';

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function normalizeHex(value: string): string | null {
  const hex = value.trim();
  if (!HEX_COLOR.test(hex)) return null;
  if (hex.length === 4) {
    return (
      '#' +
      hex
        .slice(1)
        .split('')
        .map((char) => char + char)
        .join('')
    );
  }
  return hex.toLowerCase();
}

function shade(hex: string, amount: number): string {
  const value = parseInt(hex.slice(1), 16);
  const red = Math.round(((value >> 16) & 255) * (1 - amount));
  const green = Math.round(((value >> 8) & 255) * (1 - amount));
  const blue = Math.round((value & 255) * (1 - amount));
  return `rgb(${red}, ${green}, ${blue})`;
}

function variantFromTitle(title: string): string {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash << 5) - hash + title.charCodeAt(i);
    hash |= 0;
  }
  return String((((hash % 6) + 6) % 6) + 1);
}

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
  readonly author = input<string | null>(null);
  readonly width = input<number | null>(null);
  readonly radius = input<string>('10px');
  readonly variant = input<string | null>(null);
  readonly themeColor = input<string | null>(null);

  readonly coverError = signal(false);

  readonly resolvedVariant = computed(() => this.variant() ?? variantFromTitle(this.title()));

  readonly placeholderStyle = computed(() => {
    const theme = this.themeColor();
    const tint = theme ? normalizeHex(theme) : null;
    if (!tint) return null;
    return {
      background: `linear-gradient(160deg, ${shade(tint, 0.25)} 0%, ${shade(tint, 0.62)} 100%)`,
    };
  });
}
