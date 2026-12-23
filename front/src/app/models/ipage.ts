export interface IPage {
  _id: string;
  book: string;
  pageNumber: number;
  content: string;
  totalPages: number;
  createdAt?: string;
  updatedAt?: string;
}
