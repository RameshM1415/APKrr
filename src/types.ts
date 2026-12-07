export type AppCategory =
  | 'Tools'
  | 'Entertainment'
  | 'Social'
  | 'Music & Audio'
  | 'Games';

export type FilterCategory = 'All' | AppCategory;

export const APP_CATEGORIES: AppCategory[] = [
  'Tools',
  'Entertainment',
  'Social',
  'Music & Audio',
  'Games',
];

export const FILTER_CATEGORIES: FilterCategory[] = ['All', ...APP_CATEGORIES];

export interface AppItem {
  id: string;
  name: string;
  developer: string;
  category: AppCategory;
  version: string;
  size: string;
  rating: number;
  downloads?: string;
  release_date: string;
  description: string;
  icon_url: string;
  banner_url?: string;
  screenshots: string[];
  apk_url: string;
  featured?: boolean;
  created_at?: string;
}

export interface NewAppUploadInput {
  name: string;
  developer: string;
  version: string;
  size: string;
  category: AppCategory;
  description: string;
  rating: number;
  featured: boolean;
  apkUrl: string;
  iconUrl: string;
  iconFile?: File | null;
  screenshotUrls: string[];
  screenshotFiles: File[];
}

export interface UploadProgressState {
  percent: number;
  label: string;
}
