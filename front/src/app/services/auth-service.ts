import { HttpClient } from '@angular/common/http';
import { Service, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, AuthResponse, LoginRequest, SignupRequest } from '../models/api-response';
import { IUser } from '../models/iuser';

const TOKEN_KEY = 'maktabati-token';

const authUrl = (path: string): string => `${environment.apiUrl}/auth/${path}`;

@Service()
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly tokenSignal = signal<string | null>(localStorage.getItem(TOKEN_KEY));

  readonly currentUser = signal<IUser | null>(null);
  readonly isLogged = computed(() => this.tokenSignal() !== null);
  readonly isAdmin = computed(() => this.currentUser()?.role === 'admin');

  private readonly initialize = this.init();

  private init(): void {
    if (this.tokenSignal()) {
      void this.getMe().catch(() => undefined);
    }
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  saveToken(token: string, user: IUser): void {
    this.tokenSignal.set(token);
    this.currentUser.set(user);
    localStorage.setItem(TOKEN_KEY, token);
  }

  removeToken(): void {
    this.tokenSignal.set(null);
    this.currentUser.set(null);
    localStorage.removeItem(TOKEN_KEY);
  }

  logout(): void {
    this.removeToken();
  }

  async signup(payload: SignupRequest): Promise<{ message: string }> {
    const response = await firstValueFrom(
      this.http.post<{ success: boolean; data: { message: string } }>(
        authUrl('signup'),
        payload,
      ),
    );
    return response.data;
  }

  async confirmEmail(email: string, code: string): Promise<AuthResponse> {
    const response = await firstValueFrom(
      this.http.post<AuthResponse>(authUrl('confirm-email'), { email, code }),
    );
    this.saveToken(response.token, response.data);
    return response;
  }

  async resendVerification(email: string): Promise<{ message: string }> {
    const response = await firstValueFrom(
      this.http.post<{ success: boolean; data: { message: string } }>(
        authUrl('resend-verification'),
        { email },
      ),
    );
    return response.data;
  }

  async login(payload: LoginRequest): Promise<AuthResponse> {
    const response = await firstValueFrom(this.http.post<AuthResponse>(authUrl('login'), payload));
    this.saveToken(response.token, response.data);
    return response;
  }

  async getMe(): Promise<IUser> {
    const response = await firstValueFrom(
      this.http.get<ApiResponse<IUser>>(`${environment.apiUrl}/me`),
    );
    this.currentUser.set(response.data);
    return response.data;
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const response = await firstValueFrom(
      this.http.post<{ success: boolean; data: { message: string } }>(
        authUrl('forgot-password'),
        { email },
      ),
    );
    return response.data;
  }

  async resetPassword(token: string, password: string): Promise<{ message: string }> {
    const response = await firstValueFrom(
      this.http.post<{ success: boolean; data: { message: string } }>(
        `${environment.apiUrl}/auth/reset-password/${token}`,
        { password },
      ),
    );
    return response.data;
  }
}
