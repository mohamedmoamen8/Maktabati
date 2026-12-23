import { IUser } from './iuser';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  results: number;
  total: number;
  page: number;
  data: T[];
}

export interface AuthResponse {
  success: boolean;
  token: string;
  data: IUser;
}

export interface SignupRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}
