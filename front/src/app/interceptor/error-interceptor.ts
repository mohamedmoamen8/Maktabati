import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth-service';
import { ToastService } from '../services/toast-service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const injector = inject(Injector);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const authService = injector.get(AuthService);
      const toastService = injector.get(ToastService);
      const translate = injector.get(TranslateService);
      const router = injector.get(Router);

      const isAuthPageRequest = req.url.endsWith('/auth/login') || req.url.endsWith('/auth/signup');
      const isMeRequest = req.url === `${environment.apiUrl}/me`;

      if (error.status === 401) {
        authService.removeToken();
        const url = router.url;
        if (
          !isMeRequest &&
          !url.startsWith('/login') &&
          !url.startsWith('/signup') &&
          url !== '/'
        ) {
          router.navigate(['/login'], { queryParams: { returnUrl: url } });
        }
      }

      if (!isAuthPageRequest && !isMeRequest) {
        const backendMessage = error.error?.message;
        const message =
          typeof backendMessage === 'string'
            ? backendMessage
            : String(translate.instant('auth.genericError'));
        toastService.show(message);
      }

      return throwError(() => error);
    }),
  );
};
