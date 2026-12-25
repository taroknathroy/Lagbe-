export type CategoryId = 'rent' | 'move' | 'tuition' | 'shop' | 'other';

export type AdKind = 'offer' | 'req';

export type RoleMode = 'seek' | 'give';

export type ViewMode = 'feed' | 'mine' | 'admin' | 'saved' | 'form' | 'about' | 'privacy' | 'contact';

export type SortMode = 'new' | 'low' | 'rate';

export interface Listing {
  id: string;
  kind: AdKind;
  cat: CategoryId;
  title: string;
  division: string;
  district: string;
  area: string;
  price: number;
  desc: string;
  phone: string;
  img?: string;
  owner: string;
  ownerName?: string;
  created: number;
  expires: number;
  verified: boolean;
  status?: 'active' | 'hidden';
  ratingSum?: number;
  ratingCount?: number;
  reportCount?: number;
}

export interface RatingEntry {
  adId: string;
  stars: number;
  created: number;
}

export interface ReportEntry {
  adId: string;
  created: number;
}

export type BannerSlotId = 'top-banner' | 'bottom-left' | 'bottom-right';

export interface BannerAd {
  slotId: BannerSlotId;
  title: string;
  subtitle: string;
  ctaLabel: string;
  contactOrUrl: string;
  img?: string;
  days: number;
  created: number;
  active: boolean;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  contact: string;
  subject: string;
  message: string;
  createdAt?: unknown;
}
