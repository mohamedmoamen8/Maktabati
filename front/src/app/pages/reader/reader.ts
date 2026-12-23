import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { EMPTY, catchError, filter, switchMap, tap } from 'rxjs';
import { IBook } from '../../models/ibook';
import { IProgress } from '../../models/iprogress';
import { BooksService } from '../../services/book-service';
import { ReaderService } from '../../services/reader-service';
import { LanguageService } from '../../services/language-service';
import { AuthService } from '../../services/auth-service';

type Theme = 'white' | 'sepia' | 'dark';
type Direction = 'ltr' | 'rtl';

interface ReaderSettings {
  theme: Theme;
  fontSize: number;
  soundOn: boolean;
}

const DEFAULT_SETTINGS: ReaderSettings = {
  theme: 'white',
  fontSize: 20,
  soundOn: true,
};

const STORAGE_KEY = 'maktabati-reader-settings';
const SAVE_DEBOUNCE_MS = 1000;
const MIN_FONT_SIZE = 16;
const MAX_FONT_SIZE = 36;

@Component({
  selector: 'app-reader',
  standalone: true,
  imports: [TranslatePipe, RouterLink],
  templateUrl: './reader.html',
  styleUrl: './reader.css',
})
export class Reader {
  private readonly booksService = inject(BooksService);
  private readonly readerService = inject(ReaderService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly languageService = inject(LanguageService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = input.required<string>();
  readonly page = input(1, { transform: numberAttribute });

  // Book data (loaded once)
  readonly book = signal<IBook | null>(null);
  readonly totalPages = signal(0);
  readonly bookDirection = computed<Direction>(() => {
    const b = this.book();
    return (b?.language ?? 'en').startsWith('ar') ? 'rtl' : 'ltr';
  });

  readonly isAdmin = computed(() => this.authService.currentUser()?.role === 'admin');

  // Current page state
  readonly currentPage = signal(1);
  readonly pageContent = signal('');
  readonly isLoadingPage = signal(false);
  readonly pageError = signal<string | null>(null);
  readonly isFinished = signal(false);
  readonly hasNoContent = signal(false);

  // Next page prefetch
  readonly nextPageContent = signal<string | null>(null);
  readonly isPrefetching = signal(false);

  // Theme & settings (persisted)
  readonly settings = signal<ReaderSettings>(this.loadSettings());
  readonly themeClass = computed(() => `theme-${this.settings().theme}`);

  // Speech synthesis
  readonly isSpeaking = signal(false);
  readonly speechSupported = 'speechSynthesis' in window;
  speechQueue: SpeechSynthesisUtterance[] = [];
  readonly themes: readonly Theme[] = ['white', 'sepia', 'dark'] as const;

  private get speechSynthesis(): SpeechSynthesis | undefined {
    return this.speechSupported ? window.speechSynthesis : undefined;
  }

  // Audio for page turn (silently ignore if file is missing)
  readonly pageTurnAudio: HTMLAudioElement = (() => {
    try {
      return new Audio('assets/sounds/page-turn.mp3');
    } catch {}
    return new Audio();
  })();
  readonly audioError = signal(false);

  // Reading time tracking (visible only, capped at 5 minutes per save)
  private visibleAccumulatedMs = 0;
  private visibleStartTime: number | null = null;
  private visibilityTimer: ReturnType<typeof setInterval> | null = null;
  private lastSaveTime = Date.now();

  // Save progress state
  readonly saveStatus = signal<'idle' | 'saving' | 'saved' | 'error'>('idle');
  private saveDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingSaveData: { lastPage: number; isFinished?: boolean; minutes?: number } | null =
    null;

  // UI state
  readonly showControlsMenu = signal(false);
  readonly isMobile = signal(false);

  private loadedKey = '';

  private readonly handleResize = (): void => this.checkMobile();
  private readonly handleKeyDown = (event: KeyboardEvent): void => this.onKeyDown(event);
  private readonly handleVisibilityChange = (): void => this.onVisibilityChange();

  // Computed
  readonly canGoPrevious = computed(() => this.currentPage() > 1);
  readonly canGoNext = computed(() => this.currentPage() < this.totalPages());
  readonly progressPercent = computed(() => (this.currentPage() / this.totalPages()) * 100);
  readonly pageIndicatorText = computed(() =>
    this.translate.instant('pages.reader.pageOf', {
      current: this.currentPage(),
      total: this.totalPages(),
    }),
  );
  readonly bookmarkText = computed(() => {
    const status = this.saveStatus();
    if (status === 'saving') return this.translate.instant('pages.reader.saving');
    if (status === 'saved') return this.translate.instant('pages.reader.saved');
    if (status === 'error') return this.translate.instant('pages.reader.saveError');
    return '';
  });

  private readonly bookSub = toObservable(this.id)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      switchMap((id) => {
        this.isLoadingPage.set(true);
        this.pageError.set(null);
        return this.booksService.getBookById(id).pipe(
          switchMap((response) => {
            this.book.set(response.data);
            this.totalPages.set(response.data.totalPages ?? 0);
            const initialPage = this.clampPage(this.page(), response.data.totalPages ?? 1);
            this.currentPage.set(initialPage);
            this.hasNoContent.set((response.data.totalPages ?? 0) === 0);
            this.loadedKey = `${id}:${initialPage}`;
            this.loadPage(id, initialPage);
            return EMPTY;
          }),
          catchError(() => {
            this.isLoadingPage.set(false);
            this.pageError.set(this.translate.instant('pages.reader.loadError'));
            return EMPTY;
          }),
        );
      }),
    )
    .subscribe();

  private readonly progressSub = toObservable(this.book)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      filter((b): b is IBook => !!b),
      tap((b) => {
        if (!this.authService.isLogged()) return;
        this.booksService.incrementView(b._id).catch(() => undefined);
        this.readerService
          .getProgressForBook(b._id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: (progress: IProgress | null) => {
              if (progress) {
                this.isFinished.set(progress.isFinished ?? false);
              }
            },
            error: () => undefined,
          });
      }),
    )
    .subscribe();

  private readonly pageSub = effect(() => {
    const id = this.id();
    const page = this.page();
    const book = this.book();
    if (!book || book._id !== id) return;
    const key = `${id}:${page}`;
    if (key === this.loadedKey) return;
    this.loadedKey = key;
    this.loadPage(id, page);
  });

  private readonly settingsEffect = effect(() => {
    this.saveSettings(this.settings());
  });

  private readonly pageContentEffect = effect(() => {
    this.pageContent();
    this.stopSpeech();
  });

  private readonly initialized = this.init();

  private checkMobile(): void {
    this.isMobile.set(window.innerWidth < 768);
  }

  private loadSettings(): ReaderSettings {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          theme: parsed.theme ?? DEFAULT_SETTINGS.theme,
          fontSize: Math.max(
            MIN_FONT_SIZE,
            Math.min(MAX_FONT_SIZE, parsed.fontSize ?? DEFAULT_SETTINGS.fontSize),
          ),
          soundOn: parsed.soundOn ?? DEFAULT_SETTINGS.soundOn,
        };
      }
    } catch {}
    return DEFAULT_SETTINGS;
  }

  private saveSettings(settings: ReaderSettings): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }

  private init(): void {
    this.checkMobile();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.onVisibilityChange(); // Initialize timer based on current state

    if (this.speechSupported) {
      this.speechSynthesis!.onvoiceschanged = () => {}; // Keep voices loaded
    }

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('resize', this.handleResize);
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('visibilitychange', this.handleVisibilityChange);
      if (this.visibilityTimer) clearInterval(this.visibilityTimer);
      this.stopSpeech();
      this.pageTurnAudio.pause();
      if (this.saveDebounceTimer) clearTimeout(this.saveDebounceTimer);
      void this.flushPendingSave();
    });
  }

  private clampPage(page: number, totalPages: number): number {
    if (!Number.isFinite(page) || page < 1) return 1;
    if (totalPages <= 0) return 1;
    return Math.min(page, totalPages);
  }

  private onVisibilityChange(): void {
    const now = Date.now();
    if (document.visibilityState === 'visible') {
      this.visibleStartTime = now;
      // Accumulate every second while visible
      if (!this.visibilityTimer) {
        this.visibilityTimer = setInterval(() => {
          if (this.visibleStartTime && document.visibilityState === 'visible') {
            this.visibleAccumulatedMs += 1000;
            this.visibleStartTime = now;
          }
        }, 1000);
      }
    } else {
      if (this.visibleStartTime) {
        this.visibleAccumulatedMs += now - this.visibleStartTime;
        this.visibleStartTime = null;
      }
      if (this.visibilityTimer) {
        clearInterval(this.visibilityTimer);
        this.visibilityTimer = null;
      }
    }
  }

  private getVisibleMinutes(): number {
    let totalMs = this.visibleAccumulatedMs;
    if (this.visibleStartTime && document.visibilityState === 'visible') {
      totalMs += Date.now() - this.visibleStartTime;
    }
    const minutes = Math.floor(totalMs / 60000);
    return Math.min(minutes, 5);
  }

  private resetVisibleTime(): void {
    this.visibleAccumulatedMs = 0;
    this.visibleStartTime = document.visibilityState === 'visible' ? Date.now() : null;
  }

  private loadPage(bookId: string, pageNumber: number): void {
    this.isLoadingPage.set(true);
    this.pageError.set(null);
    this.readerService
      .getPage(bookId, pageNumber)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (pageData) => {
          this.pageContent.set(pageData.content);
          this.totalPages.set(pageData.totalPages);
          this.isLoadingPage.set(false);
          this.prefetchNextPage();
          this.playPageTurnSound();
          this.debouncedSaveProgress(pageNumber);
        },
        error: (err) => {
          this.isLoadingPage.set(false);
          if (err.status === 404) {
            // Page out of range - redirect to last valid page
            const lastPage = this.totalPages();
            if (pageNumber > lastPage && lastPage > 0) {
              this.goToPage(lastPage);
            } else if (pageNumber === 1 && lastPage === 0) {
              // Book has no content at all
              this.hasNoContent.set(true);
            } else {
              this.pageError.set(this.translate.instant('pages.reader.pageNotFound'));
            }
          } else {
            this.pageError.set(this.translate.instant('pages.reader.loadError'));
          }
        },
      });
  }

  private prefetchNextPage(): void {
    const nextPage = this.currentPage() + 1;
    const b = this.book();
    if (b && nextPage <= this.totalPages() && !this.nextPageContent()) {
      this.isPrefetching.set(true);
      this.readerService
        .getPage(b._id, nextPage)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (pageData) => {
            this.nextPageContent.set(pageData.content);
            this.isPrefetching.set(false);
          },
          error: () => {
            this.isPrefetching.set(false);
          },
        });
    }
  }

  private debouncedSaveProgress(pageNumber: number): void {
    if (!this.authService.isLogged()) return;
    const b = this.book();
    if (!b) return;
    // Never unset isFinished once true; only "Read again" from book details resets it.
    const newIsFinished = this.isFinished() ? true : pageNumber >= this.totalPages();
    this.pendingSaveData = {
      lastPage: pageNumber,
      isFinished: newIsFinished,
      minutes: this.getVisibleMinutes(),
    };
    this.saveStatus.set('saving');
    if (this.saveDebounceTimer) clearTimeout(this.saveDebounceTimer);
    this.saveDebounceTimer = setTimeout(() => {
      this.flushPendingSave();
    }, SAVE_DEBOUNCE_MS);
  }

  private async flushPendingSave(): Promise<void> {
    if (!this.pendingSaveData || !this.authService.isLogged()) return;
    const b = this.book();
    if (!b) return;
    const data = this.pendingSaveData;
    try {
      await this.readerService.saveProgress(b._id, data);
      this.saveStatus.set('saved');
      this.pendingSaveData = null;
      this.resetVisibleTime();
      setTimeout(() => this.saveStatus.set('idle'), 2000);
    } catch {
      this.saveStatus.set('error');
      setTimeout(() => {
        if (this.pendingSaveData) this.flushPendingSave();
      }, 2000);
    }
  }

  goToPage(page: number): void {
    const clamped = Math.max(1, Math.min(page, this.totalPages()));
    if (clamped !== this.currentPage()) {
      this.currentPage.set(clamped);
      this.nextPageContent.set(null); // Clear prefetch
      this.updateUrlPage(clamped);
    }
  }

  private updateUrlPage(page: number): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  goPrevious(): void {
    if (this.canGoPrevious()) {
      const nextPage =
        this.bookDirection() === 'rtl' ? this.currentPage() + 1 : this.currentPage() - 1;
      this.goToPage(nextPage);
    }
  }

  goNext(): void {
    if (this.canGoNext()) {
      const nextPage =
        this.bookDirection() === 'rtl' ? this.currentPage() - 1 : this.currentPage() + 1;
      this.goToPage(nextPage);
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
      return;
    const dir = this.bookDirection();
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      dir === 'rtl' ? this.goNext() : this.goPrevious();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      dir === 'ltr' ? this.goNext() : this.goPrevious();
    } else if (event.key === 'Escape') {
      this.showControlsMenu.set(false);
    }
  }

  // Touch/swipe handling
  private touchStartX = 0;
  onTouchStart(event: TouchEvent): void {
    this.touchStartX = event.touches[0].clientX;
  }
  onTouchEnd(event: TouchEvent): void {
    const touchEndX = event.changedTouches[0].clientX;
    const diff = this.touchStartX - touchEndX;
    const threshold = 50;
    const dir = this.bookDirection();
    if (Math.abs(diff) > threshold) {
      if ((dir === 'ltr' && diff > 0) || (dir === 'rtl' && diff < 0)) {
        this.goNext();
      } else {
        this.goPrevious();
      }
    }
  }

  // Theme
  setTheme(theme: Theme): void {
    this.settings.update((s) => ({ ...s, theme }));
  }

  // Font size
  increaseFont(): void {
    this.settings.update((s) => ({ ...s, fontSize: Math.min(MAX_FONT_SIZE, s.fontSize + 1) }));
  }
  decreaseFont(): void {
    this.settings.update((s) => ({ ...s, fontSize: Math.max(MIN_FONT_SIZE, s.fontSize - 1) }));
  }

  // Sound
  toggleSound(): void {
    this.settings.update((s) => ({ ...s, soundOn: !s.soundOn }));
  }

  private playPageTurnSound(): void {
    if (this.settings().soundOn && !this.audioError()) {
      this.pageTurnAudio.currentTime = 0;
      this.pageTurnAudio.play().catch(() => {
        this.audioError.set(true);
      });
    }
  }

  // Speech synthesis
  speakPage(): void {
    if (!this.speechSupported) return;
    if (this.isSpeaking()) {
      this.stopSpeech();
      return;
    }
    const text = this.pageContent();
    if (!text.trim()) return;
    const lang = this.book()?.language?.startsWith('ar') ? 'ar' : 'en';
    const sentences = this.splitIntoSentences(text);
    if (sentences.length === 0) return;
    const voice = this.pickBestVoice(lang);
    this.speechQueue = sentences.map((s) => {
      const u = new SpeechSynthesisUtterance(s.trim());
      u.lang = lang;
      u.rate = 1;
      u.pitch = 1;
      u.volume = 1;
      u.voice = voice ?? null;
      return u;
    });
    this.speakQueueNext();
  }

  private splitIntoSentences(text: string): string[] {
    // Split on Arabic punctuation (، ؛ ؟) and Western sentence enders (. ? !)
    const parts = text.split(/([،؛؟.!?])/);
    const sentences: string[] = [];
    let current = '';
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (/^[،؛؟.!?]$/.test(part)) {
        current += part;
        const trimmed = current.trim();
        if (trimmed) sentences.push(trimmed);
        current = '';
      } else {
        current += part;
      }
    }
    const trimmed = current.trim();
    if (trimmed) sentences.push(trimmed);
    return sentences;
  }

  private pickBestVoice(lang: string): SpeechSynthesisVoice | undefined {
    const voices = speechSynthesis.getVoices();
    // Prefer exact lang match (e.g. "ar-SA" for "ar"), then startsWith
    let best: SpeechSynthesisVoice | undefined;
    for (const v of voices) {
      if (v.lang === lang) return v;
      if (!best && v.lang.startsWith(lang)) best = v;
    }
    return best;
  }

  private speakQueueNext(): void {
    if (this.speechQueue.length === 0) {
      this.isSpeaking.set(false);
      return;
    }
    const utterance = this.speechQueue.shift()!;
    utterance.onend = () => {
      this.isSpeaking.set(this.speechQueue.length > 0);
      if (this.speechQueue.length > 0) {
        this.speakQueueNext();
      }
    };
    utterance.onerror = () => {
      this.isSpeaking.set(this.speechQueue.length > 0);
      if (this.speechQueue.length > 0) {
        this.speakQueueNext();
      }
    };
    this.isSpeaking.set(true);
    this.speechSynthesis!.speak(utterance);
  }

  private stopSpeech(): void {
    if (this.speechSupported) {
      this.speechSynthesis!.cancel();
      this.speechQueue = [];
      this.isSpeaking.set(false);
    }
  }

  onRetry(): void {
    const book = this.book();
    if (!book) return;
    this.loadedKey = '';
    this.loadPage(book._id, this.currentPage());
  }

  onBackToBook(): void {
    this.router.navigate(['/books', this.book()?._id]);
  }

  onEditBook(): void {
    this.router.navigate(['/admin/books', this.book()?._id, 'edit']);
  }
}
