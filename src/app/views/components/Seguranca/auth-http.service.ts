import { Injectable } from '@angular/core';
import {
  ConnectionBackend,
  Headers,
  Http,
  Request,
  RequestOptions,
  RequestOptionsArgs,
  Response
} from '@angular/http';
import { Router } from '@angular/router';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Injectable()
export class AuthHttp extends Http {

  constructor(
    backend: ConnectionBackend,
    defaultOptions: RequestOptions,
    private router: Router
  ) {
    super(backend, defaultOptions);
  }

  request(url: string | Request, options?: RequestOptionsArgs): Observable<Response> {
    const rawUrl = typeof url === 'string' ? url : url.url;
    const isPublicEndpoint =
      rawUrl.indexOf('/oauth/token') !== -1 ||
      rawUrl.indexOf('/usuario/reset-senha/validar/') !== -1 ||
      rawUrl.indexOf('/usuario/reset-senha/confirmar') !== -1;

    // Remove qualquer access_token residual da URL
    if (typeof url === 'string') {
      url = this.stripAccessTokenFromUrl(url);
    } else if (url && url.url) {
      url.url = this.stripAccessTokenFromUrl(url.url);
    }

    if (!isPublicEndpoint) {
      const token = this.getAccessToken();
      if (token) {
        if (this.isJwtExpired(token)) {
          this.handleUnauthorized();
          return throwError({ status: 401, message: 'Sessão expirada.' });
        }

        if (typeof url === 'string') {
          if (!options) {
            options = { headers: new Headers() };
          }
          if (!options.headers) {
            options.headers = new Headers();
          }
          if (!options.headers.has('Authorization')) {
            options.headers.set('Authorization', 'Bearer ' + token);
          }
        } else if (url && url.headers) {
          if (!url.headers.has('Authorization')) {
            url.headers.set('Authorization', 'Bearer ' + token);
          }
        }
      }
    }

    return super.request(url, options).pipe(
      catchError((error: any) => {
        if (error && error.status === 401 && !isPublicEndpoint) {
          this.handleUnauthorized();
        }
        return throwError(error);
      })
    );
  }

  private stripAccessTokenFromUrl(url: string): string {
    return url
      .replace(/([?&])access_token=[^&]*&?/i, '$1')
      .replace(/[?&]$/, '');
  }

  private getAccessToken(): string | null {
    try {
      const raw = sessionStorage.getItem('token');
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      return parsed && parsed.access_token ? parsed.access_token : null;
    } catch (e) {
      return null;
    }
  }

  private isJwtExpired(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return false;
      }
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64));
      if (!payload || !payload.exp) {
        return false;
      }
      const nowSeconds = Math.floor(Date.now() / 1000);
      return payload.exp <= nowSeconds;
    } catch (e) {
      return false;
    }
  }

  private handleUnauthorized(): void {
    sessionStorage.clear();
    if (this.router && this.router.url !== '/login') {
      this.router.navigate(['/login']);
    }
  }
}
