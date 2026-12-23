import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import {
  MissingTranslationHandler,
  MissingTranslationHandlerParams,
  TranslateService,
  provideMissingTranslationHandler,
  provideTranslateService,
} from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { catchError, firstValueFrom, of } from 'rxjs';
import { authInterceptor } from './interceptor/auth-interceptor';
import { errorInterceptor } from './interceptor/error-interceptor';
import { getSavedLanguage } from './services/language-service';
import { routes } from './app.routes';

class DevMissingTranslationHandler extends MissingTranslationHandler {
  override handle(params: MissingTranslationHandlerParams): string {
    if (ngDevMode) {
      console.warn(`[i18n] Missing translation key: "${params.key}"`);
    }
    return params.key;
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    provideTranslateService({
      fallbackLang: 'ar',
      lang: 'ar',
      langs: ['ar', 'en'],
    }),
    provideMissingTranslationHandler(DevMissingTranslationHandler),
    provideTranslateHttpLoader({
      prefix: 'assets/i18n/',
      suffix: '.json',
    }),
    provideAppInitializer(() => {
      const translate = inject(TranslateService);
      return firstValueFrom(translate.use(getSavedLanguage()).pipe(catchError(() => of(null))));
    }),
  ],
};
