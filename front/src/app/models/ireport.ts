import { IBook } from './ibook';
import { IAuthor } from './iauthor';
import { ICategory } from './icategory';

export interface IReport {
  month: string;
  status: string;
  stats: {
    pagesRead: number;
    minutes: number;
    booksStarted: number;
    booksFinished: number;
  };
  matchedAuthor: {
    author: IAuthor;
    similarity: number;
  } | null;
  readerTitle: string | null;
  topCategories: Array<{
    category: ICategory;
    weight: number;
  }>;
  recommendations: IBook[];
}
