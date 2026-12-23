import { Injectable, computed, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export type Language = 'ar' | 'en';

const STORAGE_KEY = 'maktabati-lang';
const RTL_LINK_ID = 'bootstrap-rtl-theme';

export function getSavedLanguage(): Language {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === 'en' || saved === 'ar' ? saved : 'ar';
}

@Injectable({
  providedIn: 'root',
})
export class LanguageService {
  private readonly translate = inject(TranslateService);

  readonly lang = signal<Language>(getSavedLanguage());
  readonly isRtl = computed(() => this.lang() === 'ar');

  private readonly initialize = this.init();

  private init(): void {
    this.apply(this.lang());
  }

  setLanguage(language: Language): void {
    this.lang.set(language);
    localStorage.setItem(STORAGE_KEY, language);
    this.apply(language);
  }

  toggleLanguage(): void {
    this.setLanguage(this.lang() === 'ar' ? 'en' : 'ar');
  }

  pluralCategory(count: number): string {
    const lang = this.lang();
    if (lang === 'en') {
      return count === 1 ? 'one' : 'other';
    }
    const n = Math.abs(count);
    if (n === 0) return 'zero';
    if (n === 1) return 'one';
    if (n === 2) return 'two';
    const mod100 = n % 100;
    if (mod100 >= 3 && mod100 <= 10) return 'few';
    if (mod100 >= 11 && mod100 <= 99) return 'many';
    return 'other';
  }

  pluralize(count: number, baseKey: string, params: Record<string, any>): string {
    const cat = this.pluralCategory(count);
    const key = `${baseKey}${cat.charAt(0).toUpperCase() + cat.slice(1)}`;
    return this.translate.instant(key, params);
  }

  private apply(language: Language): void {
    const rtl = language === 'ar';
    document.documentElement.lang = language;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    this.applyBootstrapRtl(rtl);
    this.translate.use(language).subscribe({
      error: () => undefined,
    });
  }

  private applyBootstrapRtl(rtl: boolean): void {
    const existing = document.getElementById(RTL_LINK_ID) as HTMLLinkElement | null;
    if (!rtl) {
      existing?.remove();
      return;
    }
    if (existing) {
      return;
    }
    const link = document.createElement('link');
    link.id = RTL_LINK_ID;
    link.rel = 'stylesheet';
    link.href = 'assets/bootstrap.rtl.min.css';
    document.head.appendChild(link);
  }
}
