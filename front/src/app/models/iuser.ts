export interface IUser {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  favoriteCategories: string[];
  createdAt?: string;
  updatedAt?: string;
}
