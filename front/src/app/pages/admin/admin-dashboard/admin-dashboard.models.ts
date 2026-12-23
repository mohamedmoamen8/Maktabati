export interface MostReadBook {
  id: string;
  title: string;
  reads: number;
  coverUrl?: string;
}

export interface AdminStats {
  books: number;
  users: number;
  pages: number;
  totalReads: number;
  totalViews: number;
  mostRead: MostReadBook[];
}

export interface AdminStatsResponse {
  success: boolean;
  data: AdminStats;
}
