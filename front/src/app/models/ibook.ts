import { IAuthor } from './iauthor';
import { ICategory } from './icategory';

export interface IBook {
  _id: string;
  title: string;
  slug?: string;
  author: IAuthor;
  subjects?: string[];
  description?: string;
  language?: string;
  categories: ICategory[];
  coverUrl?: string;
  backgroundUrl?: string;
  themeColor?: string;
  totalPages?: number;
  source?: {
    provider?: string;
    externalId?: string;
  };
  viewsCount?: number;
  readsCount?: number;
  createdAt?: string;
  updatedAt?: string;
}
