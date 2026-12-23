import { IAuthor } from './iauthor';

export interface IHistory {
  _id: string;
  user: string;
  book: {
    _id: string;
    title: string;
    slug?: string;
    coverUrl?: string;
    totalPages?: number;
    author: IAuthor;
  } | null;
  pagesRead: number;
  minutes: number;
  date: string;
  createdAt?: string;
  updatedAt?: string;
}
