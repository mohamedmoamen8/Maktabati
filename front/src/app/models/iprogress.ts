import { IBook } from './ibook';

export interface IProgress {
  _id: string;
  user: string;
  book: IBook | string | null;
  lastPage: number;
  isFinished: boolean;
  lastReadAt: string;
  createdAt?: string;
  updatedAt?: string;
}
