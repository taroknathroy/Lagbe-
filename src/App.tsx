import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Eye,
  Flag,
  Handshake,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Send,
  Share2,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import type {
  AdKind,
  BannerAd,
  BannerSlotId,
  CategoryId,
  Listing,
  RatingEntry,
  ReportEntry,
  RoleMode,
  SortMode,
  ViewMode,
} from './types';
import {
  BANGLADESH_GEO,
  CATEGORIES,
  DAY_MS,
  assetUrl,
  createSeedListings,
  toBnDigits,
} from './data/bangladeshGeo';
import { ListingCard } from './components/ListingCard';
import { PostAdModal } from './components/PostAdModal';
import { ListingDetailModal } from './components/ListingDetailModal';
import { AdminPanel } from './components/AdminPanel';
import { StandaloneWebForm } from './components/StandaloneWebForm';
import { AdSpaceBanner } from './components/AdSpaceBanner';
import { AdSpaceModal } from './components/AdSpaceModal';
import { ShareModal, type GitHubShareConfig } from './components/ShareModal';
import { AboutUsPage, ContactPage, PrivacyPolicyPage } from './components/InfoPages';

const STORAGE_KEYS = {
  listings: 'lagbe_listings_v1',
  ratings: 'lagbe_ratings_v1',
  reports: 'lagbe_reports_v1',
  saved: 'lagbe_saved_v1',
  banners: 'lagbe_banners_v1',
  github: 'lagbe_github_config_v1',
  owner: 'lagbe_owner_id_v1',
  theme: 'lagbe_theme',
};

function createDefaultBanners(): Record<BannerSlotId, BannerAd | null> {
  return {
    'top-banner': {
      slotId: 'top-banner',
      title: 'ঢাকা ও চট্টগ্রামে নির্ভরযোগ্য বাসা বদল ও প্যাকিং সার্ভিস',
      subtitle: 'প্রশিক্ষিত কর্মী ও কভার্ড ভ্যানসহ নিরাপদ শিফটিং — বুকিংয়ের আগে যাচাই করে নিন।',
      ctaLabel: 'কল করুন',
      contactOrUrl: '01700000099',
      img: assetUrl('src/assets/images/bangladesh_pickup_van_1797182697929.jpg'),
      days: 30,
      created: Date.now(),
      active: true,
    },
    'bottom-left': null,
    'bottom-right': null,
  };
}

const DIVISIONS = Object.keys(BANGLADESH_GEO);

const CATEGORY_SHOWCASE: Array<{
  id: CategoryId;
  title: string;
  subtitle: string;
  image: string;
}> = [
  {
    id: 'rent',
    title: 'বাসা ভাড়া',
    subtitle: 'ফ্ল্যাট, সাবলেট ও মেস',
    image: assetUrl('src/assets/images/dhaka_flat_interior_1797182696433.jpg'),
  },
  {
    id: 'move',
    title: 'মালামাল সরানো',
    subtitle: 'পিকআপ, ভ্যান ও হেল্পার',
    image: assetUrl('src/assets/images/bangladesh_pickup_van_1797182697929.jpg'),
  },
  {
    id: 'tuition',
    title: 'টিউশন',
    subtitle: 'অভিজ্ঞ হোম টিউটর',
    image: assetUrl('src/assets/images/tuition_study_desk_1797182698834.jpg'),
  },
  {
    id: 'shop',
    title: 'দোকান ও অফিস',
    subtitle: 'বাণিজ্যিক স্পেস ভাড়া',
    image: assetUrl('src/assets/images/dhaka_office_space_1797182699124.jpg'),
  },
];

function getOrCreateOwnerId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.owner);
    if (existing) return existing;
    const created = `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    localStorage.setItem(STORAGE_KEYS.owner, created);
    return created;
  } catch {
    return 'local-user';
  }
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [ownerId] = useState<string>(() => getOrCreateOwnerId());
  const [listings, setListings] = useState<Listing[]>(() => {
    const stored = loadJson<Listing[] | null>(STORAGE_KEYS.listings, null);
    return stored && Array.isArray(stored) && stored.length > 0 ? stored : createSeedListings();
  });
  const [ratings, setRatings] = useState<RatingEntry[]>(() =>
    loadJson<RatingEntry[]>(STORAGE_KEYS.ratings, [])
  );
  const [reports, setReports] = useState<ReportEntry[]>(() =>
    loadJson<ReportEntry[]>(STORAGE_KEYS.reports, [])
  );
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.saved, [])
  );
  const [bannerAds, setBannerAds] = useState<Record<BannerSlotId, BannerAd | null>>(() =>
    loadJson<Record<BannerSlotId, BannerAd | null>>(STORAGE_KEYS.banners, createDefaultBanners())
  );
  const [gitHubConfig, setGitHubConfig] = useState<GitHubShareConfig>(() =>
    loadJson<GitHubShareConfig>(STORAGE_KEYS.github, {
      repoUrl: '',
      pagesUrl: '',
      useGitHubBase: false,
    })
  );

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const [role, setRole] = useState<RoleMode>('seek');
  const [view, setView] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const v = params.get('view');
      if (v === 'form' || v === 'about' || v === 'privacy' || v === 'contact') {
        return v;
      }
    }
    return 'feed';
  });
  const [selectedCat, setSelectedCat] = useState<CategoryId | ''>('');
  const [searchText, setSearchText] = useState('');
  const [selectedDiv, setSelectedDiv] = useState('');
  const [selectedDist, setSelectedDist] = useState('');
  const [areaQuery, setAreaQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('new');

  const [isPostOpen, setIsPostOpen] = useState(false);
  const [postPreset, setPostPreset] = useState<{ kind: AdKind; cat: CategoryId } | null>(null);
  const [activeAdSlot, setActiveAdSlot] = useState<BannerSlotId | null>(null);
  const [bgError, setBgError] = useState(false);
  const [detailListingId, setDetailListingId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('ad');
    }
    return null;
  });
  const [sharePayload, setSharePayload] = useState<{
    title: string;
    description?: string;
    queryParams: Record<string, string>;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.listings, JSON.stringify(listings));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [listings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ratings, JSON.stringify(ratings));
    } catch {
      // Ignore
    }
  }, [ratings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(reports));
    } catch {
      // Ignore
    }
  }, [reports]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedIds));
    } catch {
      // Ignore
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.banners, JSON.stringify(bannerAds));
    } catch {
      // Ignore
    }
  }, [bannerAds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.github, JSON.stringify(gitHubConfig));
    } catch {
      // Ignore
    }
  }, [gitHubConfig]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const timer = setTimeout(() => setToastMsg(null), 2800);
    return () => clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (view === 'form' || view === 'about' || view === 'privacy' || view === 'contact') {
      url.searchParams.set('view', view);
    } else {
      url.searchParams.delete('view');
    }
    if (detailListingId) {
      url.searchParams.set('ad', detailListingId);
    } else {
      url.searchParams.delete('ad');
    }
    window.history.replaceState({}, '', url.toString());
  }, [view, detailListingId]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, next ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  };

  const getReportCount = (id: string) => reports.filter((r) => r.adId === id).length;

  const hasReported = (id: string) => reports.some((r) => r.adId === id);

  const getRatingInfo = (id: string) => {
    const entries = ratings.filter((r) => r.adId === id);
    if (entries.length === 0) return null;
    const sum = entries.reduce((acc, r) => acc + r.stars, 0);
    return { avg: sum / entries.length, count: entries.length };
  };

  const getUserRating = (id: string) => {
    const entry = ratings.find((r) => r.adId === id);
    return entry ? entry.stars : null;
  };

  const isVisibleInPublicFeed = (item: Listing) => {
    const isMine = item.owner === ownerId;
    if (item.expires < Date.now() && !isMine && view !== 'admin') return false;
    if (getReportCount(item.id) >= 3 && !isMine && view !== 'admin') return false;
    return true;
  };

  const wantKind: AdKind = role === 'seek' ? 'offer' : 'req';

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    CATEGORIES.forEach((c) => {
      counts[c.id] = 0;
    });

    listings.forEach((item) => {
      if (view === 'mine') {
        if (item.owner !== ownerId) return;
      } else if (view === 'saved') {
        if (!savedIds.includes(item.id)) return;
      } else {
        if (item.kind !== wantKind || !isVisibleInPublicFeed(item)) return;
      }
      counts.all += 1;
      counts[item.cat] = (counts[item.cat] ?? 0) + 1;
    });

    return counts;
  }, [listings, view, wantKind, ownerId, savedIds, reports]);

  const filteredListings = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const aq = areaQuery.trim().toLowerCase();

    const list = listings.filter((item) => {
      if (view === 'mine') {
        if (item.owner !== ownerId) return false;
      } else if (view === 'saved') {
        if (!savedIds.includes(item.id)) return false;
      } else {
        if (item.kind !== wantKind) return false;
        if (!isVisibleInPublicFeed(item)) return false;
      }

      if (selectedCat && item.cat !== selectedCat) return false;
      if (selectedDiv && item.division !== selectedDiv) return false;
      if (selectedDist && item.district !== selectedDist) return false;
      if (aq && !item.area.toLowerCase().includes(aq)) return false;
      if (
        q &&
        !`${item.title} ${item.desc} ${item.area} ${item.district}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'low') return a.price - b.price;
      if (sortMode === 'rate') {
        const ra = getRatingInfo(a.id)?.avg ?? 0;
        const rb = getRatingInfo(b.id)?.avg ?? 0;
        return rb - ra;
      }
      return b.created - a.created;
    });
  }, [
    listings,
    view,
    wantKind,
    selectedCat,
    selectedDiv,
    selectedDist,
    areaQuery,
    searchText,
    sortMode,
    ownerId,
    savedIds,
    ratings,
    reports,
  ]);

  const activeFiltersCount = [
    selectedCat,
    searchText.trim(),
    selectedDiv,
    selectedDist,
    areaQuery.trim(),
  ].filter(Boolean).length;

  const resetFilters = () => {
    setSelectedCat('');
    setSearchText('');
    setSelectedDiv('');
    setSelectedDist('');
    setAreaQuery('');
    setSortMode('new');
  };

  const handleRoleChange = (nextRole: RoleMode) => {
    setRole(nextRole);
    setView('feed');
  };

  const handleShowcaseClick = (catId: CategoryId) => {
    setView('feed');
    setSelectedCat(catId);
    const board = document.getElementById('board');
    if (board) {
      board.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePostAd = (newAd: Listing) => {
    setListings((prev) => [newAd, ...prev]);
    setIsPostOpen(false);
    setView('feed');
    setRole(newAd.kind === 'offer' ? 'seek' : 'give');
    setSelectedCat('');
    showToast('আপনার বিজ্ঞাপনটি সফলভাবে প্রকাশিত হয়েছে');
  };

  const handleRate = (adId: string, stars: number) => {
    setRatings((prev) => {
      const others = prev.filter((r) => r.adId !== adId);
      return [...others, { adId, stars, created: Date.now() }];
    });
    showToast(`${toBnDigits(stars)} স্টার রেটিং দেওয়া হয়েছে`);
  };

  const handleReport = (adId: string) => {
    if (hasReported(adId)) return;
    setReports((prev) => [...prev, { adId, created: Date.now() }]);
    showToast('রিপোর্ট জমা হয়েছে। ধন্যবাদ।');
  };

  const handleRenew = (adId: string) => {
    setListings((prev) =>
      prev.map((item) =>
        item.id === adId ? { ...item, expires: Date.now() + 30 * DAY_MS } : item
      )
    );
    showToast('বিজ্ঞাপনের মেয়াদ আরও ৩০ দিন বাড়ানো হয়েছে');
  };

  const handleDelete = (adId: string) => {
    setListings((prev) => prev.filter((item) => item.id !== adId));
    if (detailListingId === adId) setDetailListingId(null);
    showToast('বিজ্ঞাপনটি মুছে ফেলা হয়েছে');
  };

  const handleToggleVerify = (adId: string) => {
    setListings((prev) =>
      prev.map((item) =>
        item.id === adId ? { ...item, verified: !item.verified } : item
      )
    );
    showToast('ভেরিফিকেশন স্ট্যাটাস আপডেট হয়েছে');
  };

  const handleClearReports = (adId: string) => {
    setReports((prev) => prev.filter((r) => r.adId !== adId));
    showToast('রিপোর্টগুলো পরিষ্কার করা হয়েছে');
  };

  const handleToggleSave = (adId: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(adId);
      const next = exists ? prev.filter((id) => id !== adId) : [...prev, adId];
      showToast(exists ? 'সেভ তালিকা থেকে সরানো হয়েছে' : 'বিজ্ঞাপনটি সেভ করা হয়েছে');
      return next;
    });
  };

  const handleResetDemoData = () => {
    setListings(createSeedListings());
    setRatings([]);
    setReports([]);
    setSavedIds([]);
    setBannerAds(createDefaultBanners());
    resetFilters();
    setView('feed');
    showToast('নমুনা বিজ্ঞাপনগুলো পুনরায় লোড করা হয়েছে');
  };

  const handleSaveBanner = (banner: BannerAd) => {
    setBannerAds((prev) => ({ ...prev, [banner.slotId]: banner }));
    setActiveAdSlot(null);
    showToast('বিজ্ঞাপন স্পেস আপডেট হয়েছে');
  };

  const handleToggleBannerActive = (slotId: BannerSlotId) => {
    setBannerAds((prev) => {
      const current = prev[slotId];
      if (!current) return prev;
      return { ...prev, [slotId]: { ...current, active: !current.active } };
    });
    showToast('ব্যানার স্ট্যাটাস পরিবর্তন হয়েছে');
  };

  const handleRemoveBanner = (slotId: BannerSlotId) => {
    setBannerAds((prev) => ({ ...prev, [slotId]: null }));
    showToast('বিজ্ঞাপন স্পেসটি খালি করা হয়েছে');
  };

  const openListingShare = (listing: Listing) => {
    setSharePayload({
      title: listing.title,
      description: `${[listing.area, listing.district].filter(Boolean).join(', ')} · ৳${toBnDigits(listing.price)}`,
      queryParams: { ad: listing.id },
    });
  };

  const openBoardShare = () => {
    const queryParams: Record<string, string> = {};
    if (view === 'form') queryParams.view = 'form';
    setSharePayload({
      title: view === 'form' ? 'লাগবে – বিজ্ঞাপন ওয়েব ফর্ম' : 'লাগবে – ভাড়া, ভ্যান ও টিউশন বোর্ড',
      description: 'বাসা ভাড়া, ভ্যান-পিকআপ ও টিউশনের নির্ভরযোগ্য স্থানীয় বিজ্ঞাপন বোর্ড',
      queryParams,
    });
  };

  const detailListing = useMemo(
    () => listings.find((l) => l.id === detailListingId) ?? null,
    [listings, detailListingId]
  );

  const availableDistricts = selectedDiv ? BANGLADESH_GEO[selectedDiv] ?? [] : [];

  const navigateToView = (nextView: ViewMode) => {
    setView(nextView);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const isStandalonePage =
    view === 'form' || view === 'about' || view === 'privacy' || view === 'contact';

  const feedTitle =
    view === 'mine'
      ? 'আমার দেওয়া বিজ্ঞাপন'
      : view === 'saved'
        ? 'সেভ করা বিজ্ঞাপন'
        : view === 'admin'
          ? 'মডারেশন ও অ্যাডমিন'
          : view === 'form'
            ? 'বিজ্ঞাপন ওয়েব ফর্ম'
            : view === 'about'
              ? 'আমাদের সম্পর্কে'
              : view === 'privacy'
                ? 'গোপনীয়তা নীতি'
                : view === 'contact'
                  ? 'যোগাযোগ'
                  : role === 'seek'
                    ? 'যারা ভাড়া, ভ্যান বা টিউশন দিচ্ছেন'
                    : 'যারা ভাড়া, ভ্যান বা টিউটর খুঁজছেন';

  const myAdsCount = listings.filter((l) => l.owner === ownerId).length;

  return (
    <div className="relative min-h-screen bg-[#F6F7F3] text-[#17211E] dark:bg-[#0F1613] dark:text-[#EAF1ED]">
      {/* Atmospheric Background Photograph with Measured Scrim */}
      {!bgError && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            src={assetUrl('src/assets/images/dhaka_neighborhood_backdrop_1797186462820.jpg')}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBgError(true)}
            className="h-full w-full object-cover object-center opacity-45 dark:opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#F6F7F3]/55 via-[#F6F7F3]/82 to-[#F6F7F3]/95 dark:from-[#0F1613]/60 dark:via-[#0F1613]/85 dark:to-[#0F1613]/96" />
        </div>
      )}

      {/* Top Bar: Strict 3-zone contract */}
      <header className="sticky top-0 z-40 border-b border-[#DCE3DE]/80 bg-[#F6F7F3]/85 backdrop-blur-md dark:border-[#24322C]/80 dark:bg-[#0F1613]/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setView('feed');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-2xl font-bold tracking-tight text-[#0F5C4D] whitespace-nowrap shrink-0 dark:text-[#5FD1AF]"
          >
            লাগবে
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#495852] dark:text-[#A4B5AE]"
          >
            <button
              type="button"
              onClick={() => setView('feed')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#17211E] dark:hover:text-[#EAF1ED] ${
                view === 'feed'
                  ? 'border-b-2 border-[#0F5C4D] font-semibold text-[#0F5C4D] dark:border-[#5FD1AF] dark:text-[#5FD1AF]'
                  : ''
              }`}
            >
              সব বিজ্ঞাপন
            </button>
            <button
              type="button"
              onClick={() => setView('form')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#17211E] dark:hover:text-[#EAF1ED] ${
                view === 'form'
                  ? 'border-b-2 border-[#0F5C4D] font-semibold text-[#0F5C4D] dark:border-[#5FD1AF] dark:text-[#5FD1AF]'
                  : ''
              }`}
            >
              ওয়েব ফর্ম
            </button>
            <button
              type="button"
              onClick={() => setView('mine')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#17211E] dark:hover:text-[#EAF1ED] ${
                view === 'mine'
                  ? 'border-b-2 border-[#0F5C4D] font-semibold text-[#0F5C4D] dark:border-[#5FD1AF] dark:text-[#5FD1AF]'
                  : ''
              }`}
            >
              আমার বিজ্ঞাপন ({toBnDigits(myAdsCount)})
            </button>
            <button
              type="button"
              onClick={() => setView('saved')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#17211E] dark:hover:text-[#EAF1ED] ${
                view === 'saved'
                  ? 'border-b-2 border-[#0F5C4D] font-semibold text-[#0F5C4D] dark:border-[#5FD1AF] dark:text-[#5FD1AF]'
                  : ''
              }`}
            >
              সেভ করা ({toBnDigits(savedIds.length)})
            </button>
            <button
              type="button"
              onClick={() => setView(view === 'admin' ? 'feed' : 'admin')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[#17211E] dark:hover:text-[#EAF1ED] ${
                view === 'admin'
                  ? 'border-b-2 border-[#0F5C4D] font-semibold text-[#0F5C4D] dark:border-[#5FD1AF] dark:text-[#5FD1AF]'
                  : ''
              }`}
            >
              অ্যাডমিন
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsPostOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#F2B134] px-4 py-2 text-sm font-bold text-[#3B2800] shadow-xs transition-colors hover:bg-[#E5A424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C4D] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              {role === 'seek' ? 'রিকোয়েস্ট দিন' : 'বিজ্ঞাপন দিন'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        {/* Hero & Role Switcher (shown on directory views; hidden on standalone pages) */}
        {!isStandalonePage && (
        <section className="grid grid-cols-1 items-stretch gap-8 py-8 lg:grid-cols-12 lg:py-10">
          <div className="flex flex-col justify-between rounded-2xl border border-[#DCE3DE]/70 bg-white/75 p-6 backdrop-blur-sm lg:col-span-7 dark:border-[#25342E]/70 dark:bg-[#141F1B]/75">
            <div>
              <p className="text-sm font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">
                বাংলাদেশের স্থানীয় বিজ্ঞাপন বোর্ড
              </p>
              <h1
                className="mt-2 font-display text-[clamp(2rem,3.6vw,3.15rem)] leading-[1.2] text-[#17211E] dark:text-[#EAF1ED]"
                style={{ textWrap: 'balance' }}
              >
                ভাড়া, ভ্যান ও টিউশন—সব দরকারি বিজ্ঞাপন এক জায়গায়
              </h1>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-[#495852] dark:text-[#A4B5AE]">
                দালাল বা বাড়তি মাধ্যম ছাড়াই সরাসরি বাড়ির মালিক, পিকআপ চালক ও শিক্ষকের সাথে যোগাযোগ করুন। আপনার প্রয়োজন অনুযায়ী নিচের যেকোনো একটি মোড বেছে নিন।
              </p>
            </div>

            {/* Two-Way Role Switcher */}
            <div
              role="group"
              aria-label="আপনি কী করতে চান"
              className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2"
            >
              <button
                type="button"
                aria-pressed={role === 'seek'}
                onClick={() => handleRoleChange('seek')}
                className={`group flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B134] ${
                  role === 'seek'
                    ? 'border-[#0F5C4D] bg-[#E5F2ED] dark:border-[#4FC3A1] dark:bg-[#173128]'
                    : 'border-[#DCE3DE] bg-white hover:border-[#B6C4BC] dark:border-[#25342E] dark:bg-[#16211D] dark:hover:border-[#344940]'
                }`}
              >
                <div>
                  <span className="block text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
                    আমি খুঁজছি
                  </span>
                  <span className="mt-0.5 block text-sm text-[#4E5C56] dark:text-[#98ABA4]">
                    বাসা ভাড়া নেব, ভ্যান লাগবে বা টিউটর চাই
                  </span>
                </div>
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    role === 'seek'
                      ? 'bg-[#0F5C4D] text-white dark:bg-[#4FC3A1] dark:text-[#08241B]'
                      : 'bg-[#F0F4F1] text-[#4E5C56] dark:bg-[#1E2C27] dark:text-[#98ABA4]'
                  }`}
                >
                  <Search className="h-4 w-4" />
                </span>
              </button>

              <button
                type="button"
                aria-pressed={role === 'give'}
                onClick={() => handleRoleChange('give')}
                className={`group flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B134] ${
                  role === 'give'
                    ? 'border-[#0F5C4D] bg-[#E5F2ED] dark:border-[#4FC3A1] dark:bg-[#173128]'
                    : 'border-[#DCE3DE] bg-white hover:border-[#B6C4BC] dark:border-[#25342E] dark:bg-[#16211D] dark:hover:border-[#344940]'
                }`}
              >
                <div>
                  <span className="block text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
                    আমি দিতে চাই
                  </span>
                  <span className="mt-0.5 block text-sm text-[#4E5C56] dark:text-[#98ABA4]">
                    ভাড়া দেব, গাড়ি আছে বা পড়াতে চাই
                  </span>
                </div>
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    role === 'give'
                      ? 'bg-[#0F5C4D] text-white dark:bg-[#4FC3A1] dark:text-[#08241B]'
                      : 'bg-[#F0F4F1] text-[#4E5C56] dark:bg-[#1E2C27] dark:text-[#98ABA4]'
                  }`}
                >
                  <Send className="h-4 w-4" />
                </span>
              </button>
            </div>
          </div>

          {/* Right Column: 2x2 Visual Category Mosaic */}
          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            {CATEGORY_SHOWCASE.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => handleShowcaseClick(tile.id)}
                className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#DCE3DE] bg-[#E8ECE9] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B134] lg:h-full dark:border-[#25342E] dark:bg-[#1B2823]"
              >
                <img
                  src={tile.image}
                  alt={tile.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold leading-tight">{tile.title}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-80 transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <span className="mt-0.5 block text-xs text-white/80">{tile.subtitle}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
        )}

        {/* Mobile Secondary Nav (since top nav hides below md for single-row cleanliness) */}
        <div className="no-scrollbar mb-5 flex items-center gap-2 overflow-x-auto pb-1 md:hidden">
          {[
            { id: 'feed' as ViewMode, label: 'সব বিজ্ঞাপন' },
            { id: 'form' as ViewMode, label: 'ওয়েব ফর্ম' },
            { id: 'mine' as ViewMode, label: `আমার বিজ্ঞাপন (${toBnDigits(myAdsCount)})` },
            { id: 'saved' as ViewMode, label: `সেভ করা (${toBnDigits(savedIds.length)})` },
            { id: 'admin' as ViewMode, label: 'অ্যাডমিন' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                view === tab.id
                  ? 'border-[#0F5C4D] bg-[#0F5C4D] text-white dark:border-[#4FC3A1] dark:bg-[#4FC3A1] dark:text-[#08241B]'
                  : 'border-[#DCE3DE] bg-white text-[#495852] dark:border-[#25342E] dark:bg-[#16211D] dark:text-[#A4B5AE]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Filter Workbench (hidden on standalone pages for clean focus) */}
        {!isStandalonePage && (
        <section
          id="board"
          aria-label="খোঁজা ও ফিল্টার"
          className="scroll-mt-20 rounded-2xl border border-[#DCE3DE] bg-white p-4 shadow-2xs sm:p-5 dark:border-[#25342E] dark:bg-[#16211D]"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7A74]" />
              <input
                type="search"
                aria-label="খুঁজুন"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="খুঁজুন: যেমন ২ রুম, পিকআপ, ক্লাস ৮"
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] py-2 pr-3 pl-10 text-sm text-[#17211E] placeholder:text-[#6B7A74] focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED] dark:placeholder:text-[#798D85]"
              />
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="বিভাগ"
                value={selectedDiv}
                onChange={(e) => {
                  setSelectedDiv(e.target.value);
                  setSelectedDist('');
                }}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm text-[#17211E] focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED]"
              >
                <option value="">সব বিভাগ</option>
                {DIVISIONS.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="জেলা"
                value={selectedDist}
                onChange={(e) => setSelectedDist(e.target.value)}
                disabled={!selectedDiv}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm text-[#17211E] disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED]"
              >
                <option value="">সব জেলা</option>
                {availableDistricts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <input
                type="text"
                aria-label="এলাকা"
                value={areaQuery}
                onChange={(e) => setAreaQuery(e.target.value)}
                placeholder="এলাকা (থানা/মহল্লা)"
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm text-[#17211E] placeholder:text-[#6B7A74] focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED] dark:placeholder:text-[#798D85]"
              />
            </div>

            <div className="lg:col-span-2">
              <div className="relative">
                <SlidersHorizontal className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7A74]" />
                <select
                  aria-label="সাজান"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] py-2 pr-3 pl-9 text-sm text-[#17211E] focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED]"
                >
                  <option value="new">নতুন আগে</option>
                  <option value="low">কম দাম আগে</option>
                  <option value="rate">রেটিং বেশি আগে</option>
                </select>
              </div>
            </div>
          </div>

          {/* Category Filter Tabs + Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8ECE9] pt-4 dark:border-[#24322C]">
            <div
              role="group"
              aria-label="ক্যাটেগরি ফিল্টার"
              className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto"
            >
              <button
                type="button"
                aria-pressed={selectedCat === ''}
                onClick={() => setSelectedCat('')}
                className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  selectedCat === ''
                    ? 'bg-[#0F5C4D] text-white dark:bg-[#4FC3A1] dark:text-[#08241B]'
                    : 'bg-[#F1F5F2] text-[#3F4E48] hover:bg-[#E4EBE6] dark:bg-[#1B2823] dark:text-[#B8C7C0] dark:hover:bg-[#23342D]'
                }`}
              >
                সব <span className="ml-1 tabular-nums opacity-80">({toBnDigits(categoryCounts.all)})</span>
              </button>

              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={selectedCat === cat.id}
                  onClick={() => setSelectedCat(cat.id)}
                  className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    selectedCat === cat.id
                      ? 'bg-[#0F5C4D] text-white dark:bg-[#4FC3A1] dark:text-[#08241B]'
                      : 'bg-[#F1F5F2] text-[#3F4E48] hover:bg-[#E4EBE6] dark:bg-[#1B2823] dark:text-[#B8C7C0] dark:hover:bg-[#23342D]'
                  }`}
                >
                  {cat.name}{' '}
                  <span className="ml-1 tabular-nums opacity-80">
                    ({toBnDigits(categoryCounts[cat.id] ?? 0)})
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] px-3 py-1.5 text-xs font-semibold text-[#495852] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:text-[#A4B5AE] dark:hover:bg-[#1E2C27]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  ফিল্টার মুছুন
                </button>
              )}

              <button
                type="button"
                onClick={openBoardShare}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] px-3 py-1.5 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:text-[#EAF1ED] dark:hover:bg-[#1E2C27]"
              >
                <Share2 className="h-3.5 w-3.5 text-[#0F5C4D] dark:text-[#5FD1AF]" />
                শেয়ার ও GitHub
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'লাইট মোডে যান' : 'ডার্ক মোডে যান'}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] px-3 py-1.5 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:text-[#EAF1ED] dark:hover:bg-[#1E2C27]"
              >
                {isDark ? <Sun className="h-3.5 w-3.5 text-[#F2B134]" /> : <Moon className="h-3.5 w-3.5 text-[#0F5C4D]" />}
                {isDark ? 'লাইট' : 'ডার্ক'}
              </button>
            </div>
          </div>
        </section>
        )}

        {/* Top Banner Ad Space (shown on main feed) */}
        {view === 'feed' && (
          <div className="mt-6">
            <AdSpaceBanner
              slotId="top-banner"
              slotLabel="প্রধান ব্যানার স্পেস"
              dimensionsHint="ওয়াইড ব্যানার · ১২০×৭০ বা ৯৬০×২৪০"
              ad={bannerAds['top-banner']}
              variant="wide"
              onBookSlot={(slot) => setActiveAdSlot(slot)}
            />
          </div>
        )}

        {/* Active View Header */}
        <div className="mt-8 mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#17211E] dark:text-[#EAF1ED]">{feedTitle}</h2>
            <p className="mt-0.5 text-sm tabular-nums text-[#54635D] dark:text-[#98ABA4]">
              {view === 'admin'
                ? `মোট ${toBnDigits(listings.length)}টি বিজ্ঞাপন পর্যালোচনার জন্য আছে`
                : view === 'form'
                  ? 'এই ফর্মটি পূরণ করে সরাসরি বিজ্ঞাপন জমা দিন বা আলাদা HTML কপি নিন'
                  : view === 'about'
                    ? 'লাগবে প্ল্যাটফর্মের লক্ষ্য, সুবিধা এবং কার্যপদ্ধতি'
                    : view === 'privacy'
                      ? 'ব্যবহারকারীর তথ্য সুরক্ষা ও বিজ্ঞাপন সংক্রান্ত নীতিমালা'
                      : view === 'contact'
                        ? 'যেকোনো প্রশ্ন, পরামর্শ বা বিজ্ঞাপন স্পেস বুকিংয়ের জন্য যোগাযোগ করুন'
                        : `মোট ${toBnDigits(filteredListings.length)}টি বিজ্ঞাপন পাওয়া গেছে`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {view === 'feed' && (
              <button
                type="button"
                onClick={() => {
                  setPostPreset({ kind: 'offer', cat: 'rent' });
                  setIsPostOpen(true);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0F5C4D]/35 bg-[#E5F2ED] px-3.5 py-1.5 text-sm font-semibold text-[#0F5C4D] transition-colors hover:bg-[#D4EAE1] whitespace-nowrap dark:border-[#4FC3A1]/40 dark:bg-[#173128] dark:text-[#5FD1AF]"
              >
                <Plus className="h-4 w-4" />
                বাসা ভাড়া হবে? পোস্ট করুন
              </button>
            )}

            {view !== 'feed' && (
              <button
                type="button"
                onClick={() => setView('feed')}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-[#D4DCD6] bg-white px-3.5 py-1.5 text-sm font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#16211D] dark:text-[#EAF1ED]"
              >
                মূল তালিকায় ফিরুন
              </button>
            )}
          </div>
        </div>

        {/* Form, Info Pages, Admin View, or Listings Grid */}
        {view === 'about' ? (
          <AboutUsPage onNavigateView={navigateToView} />
        ) : view === 'privacy' ? (
          <PrivacyPolicyPage onNavigateView={navigateToView} />
        ) : view === 'contact' ? (
          <ContactPage onNavigateView={navigateToView} onToast={showToast} />
        ) : view === 'form' ? (
          <StandaloneWebForm
            initialKind={role === 'seek' ? 'req' : 'offer'}
            ownerId={ownerId}
            onSubmitListing={(newAd) => {
              setListings((prev) => [newAd, ...prev]);
              showToast('আপনার বিজ্ঞাপনটি সফলভাবে প্রকাশিত হয়েছে');
            }}
            onViewFeed={() => {
              navigateToView('feed');
            }}
            onShareForm={() =>
              setSharePayload({
                title: 'লাগবে – বিজ্ঞাপন জমা দেওয়ার ওয়েব ফর্ম',
                description: 'সরাসরি অনলাইনে নতুন বিজ্ঞাপন জমা দিন',
                queryParams: { view: 'form' },
              })
            }
            onToast={showToast}
          />
        ) : view === 'admin' ? (
          <AdminPanel
            listings={listings}
            bannerAds={bannerAds}
            getReportCount={getReportCount}
            onToggleVerify={handleToggleVerify}
            onClearReports={handleClearReports}
            onDelete={handleDelete}
            onEditBanner={(slot) => setActiveAdSlot(slot)}
            onToggleBannerActive={handleToggleBannerActive}
            onRemoveBanner={handleRemoveBanner}
          />
        ) : filteredListings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5CE] bg-white/70 px-6 py-14 text-center dark:border-[#2A3B34] dark:bg-[#16211D]/60">
            <h3 className="text-lg font-semibold text-[#17211E] dark:text-[#EAF1ED]">
              কোনো বিজ্ঞাপন পাওয়া যায়নি
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#54635D] dark:text-[#98ABA4]">
              {view === 'mine'
                ? 'আপনি এখনো কোনো বিজ্ঞাপন প্রকাশ করেননি। উপরের বাটন থেকে আপনার প্রথম বিজ্ঞাপনটি দিন।'
                : view === 'saved'
                  ? 'আপনি এখনো কোনো বিজ্ঞাপন সেভ করেননি। পছন্দের বিজ্ঞাপনের বুকমার্ক আইকনে চাপ দিন।'
                  : 'অন্য ক্যাটেগরি বা এলাকা বেছে দেখুন, অথবা নিজেই একটি নতুন বিজ্ঞাপন যোগ করুন।'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[42px] rounded-xl border border-[#D4DCD6] bg-white px-4 py-2 text-sm font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] dark:border-[#2B3D36] dark:bg-[#16211D] dark:text-[#EAF1ED]"
                >
                  ফিল্টার রিসেট করুন
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsPostOpen(true)}
                className="min-h-[42px] rounded-xl bg-[#0F5C4D] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B4A3E] dark:bg-[#4FC3A1] dark:text-[#08241B]"
              >
                + নতুন বিজ্ঞাপন দিন
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" aria-live="polite">
            {filteredListings.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                isMine={item.owner === ownerId}
                isSaved={savedIds.includes(item.id)}
                role={role}
                ratingInfo={getRatingInfo(item.id)}
                reportCount={getReportCount(item.id)}
                hasReported={hasReported(item.id)}
                onOpenDetail={(l) => setDetailListingId(l.id)}
                onShare={openListingShare}
                onToggleSave={handleToggleSave}
                onRate={handleRate}
                onReport={handleReport}
                onRenew={handleRenew}
                onDelete={handleDelete}
                onToast={showToast}
              />
            ))}
          </div>
        )}

        {/* Dual Featured Ad Spaces (shown on directory feed) */}
        {view === 'feed' && (
          <section aria-label="ফিচার্ড বিজ্ঞাপন স্পেস" className="mt-12">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#17211E] dark:text-[#EAF1ED]">
                  বিজ্ঞাপন স্পেস
                </h2>
                <p className="text-xs text-[#54635D] dark:text-[#98ABA4]">
                  ব্যবসা বা সেবার বিশেষ প্রচারণার জন্য নির্ধারিত স্লট
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveAdSlot('bottom-left')}
                className="text-xs font-semibold text-[#0F5C4D] underline-offset-2 hover:underline dark:text-[#5FD1AF]"
              >
                ব্যানার বিজ্ঞাপন দিন
              </button>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <AdSpaceBanner
                slotId="bottom-left"
                slotLabel="ফিচার্ড স্পেস – বাম"
                dimensionsHint="১৬:৭ ব্যানার স্লট"
                ad={bannerAds['bottom-left']}
                variant="card"
                onBookSlot={(slot) => setActiveAdSlot(slot)}
              />
              <AdSpaceBanner
                slotId="bottom-right"
                slotLabel="ফিচার্ড স্পেস – ডান"
                dimensionsHint="১৬:৭ ব্যানার স্লট"
                ad={bannerAds['bottom-right']}
                variant="card"
                onBookSlot={(slot) => setActiveAdSlot(slot)}
              />
            </div>
          </section>
        )}

        {/* Safety Guidance Section */}
        <section
          id="safety"
          className="mt-14 scroll-mt-20 rounded-2xl border border-[#DCE3DE] bg-white p-6 sm:p-8 dark:border-[#25342E] dark:bg-[#16211D]"
        >
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-[#0F5C4D] dark:text-[#5FD1AF]" />
            <h2 className="text-lg font-bold text-[#17211E] dark:text-[#EAF1ED]">
              নিরাপদ লেনদেনের পরামর্শ
            </h2>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F2ED] text-[#0F5C4D] dark:bg-[#19332A] dark:text-[#5FD1AF]">
                <Eye className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#17211E] dark:text-[#EAF1ED]">
                  অগ্রিমের আগে নিজে দেখুন
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#54635D] dark:text-[#98ABA4]">
                  বাসা, অফিস বা গাড়ি ভাড়ার আগে সরেজমিনে দেখে এবং কাগজপত্র যাচাই করে তবেই বুকিং মানি দিন।
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F2ED] text-[#0F5C4D] dark:bg-[#19332A] dark:text-[#5FD1AF]">
                <Handshake className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#17211E] dark:text-[#EAF1ED]">
                  সামনাসামনি লেনদেন করুন
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#54635D] dark:text-[#98ABA4]">
                  পরিচিত বা জনসমাগমপূর্ণ স্থানে দেখা করুন এবং আর্থিক লেনদেনের স্পষ্ট রসিদ সংরক্ষণ করুন।
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FCECEB] text-[#B83B2E] dark:bg-[#311B18] dark:text-[#FF8A7A]">
                <Flag className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#17211E] dark:text-[#EAF1ED]">
                  সন্দেহ হলে রিপোর্ট করুন
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#54635D] dark:text-[#98ABA4]">
                  ভুয়া তথ্য বা প্রতারণামূলক বিজ্ঞাপন দেখলে রিপোর্ট বাটনে চাপ দিন। ৩টি রিপোর্টেই বিজ্ঞাপনটি লুকিয়ে যাবে।
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#DCE3DE] bg-white/80 py-6 backdrop-blur-xs dark:border-[#24322C] dark:bg-[#121B17]/85">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-[#54635D] sm:flex-row sm:px-6 lg:px-8 dark:text-[#8FA39B]">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold text-[#0F5C4D] dark:text-[#5FD1AF]">
              লাগবে
            </span>
            <span aria-hidden="true">·</span>
            <span>বাসা ভাড়া, ভ্যান-পিকআপ ও টিউশন বোর্ড</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => navigateToView('about')}
              className="font-medium underline-offset-2 hover:text-[#17211E] hover:underline dark:hover:text-[#EAF1ED]"
            >
              আমাদের সম্পর্কে (About Us)
            </button>
            <button
              type="button"
              onClick={() => navigateToView('privacy')}
              className="font-medium underline-offset-2 hover:text-[#17211E] hover:underline dark:hover:text-[#EAF1ED]"
            >
              গোপনীয়তা নীতি (Privacy Policy)
            </button>
            <button
              type="button"
              onClick={() => navigateToView('contact')}
              className="font-medium underline-offset-2 hover:text-[#17211E] hover:underline dark:hover:text-[#EAF1ED]"
            >
              যোগাযোগ (Contact)
            </button>
            <button
              type="button"
              onClick={openBoardShare}
              className="font-medium underline-offset-2 hover:text-[#17211E] hover:underline dark:hover:text-[#EAF1ED]"
            >
              লিংক শেয়ার ও GitHub সেটআপ
            </button>
            <button
              type="button"
              onClick={handleResetDemoData}
              className="font-medium underline-offset-2 hover:text-[#17211E] hover:underline dark:hover:text-[#EAF1ED]"
            >
              নমুনা বিজ্ঞাপন পুনরায় লোড করুন
            </button>
          </div>
        </div>
      </footer>

      <PostAdModal
        open={isPostOpen}
        initialKind={postPreset ? postPreset.kind : role === 'seek' ? 'req' : 'offer'}
        initialCat={postPreset ? postPreset.cat : 'rent'}
        ownerId={ownerId}
        onClose={() => {
          setIsPostOpen(false);
          setPostPreset(null);
        }}
        onSubmit={(ad) => {
          setPostPreset(null);
          handlePostAd(ad);
        }}
      />

      <AdSpaceModal
        open={activeAdSlot !== null}
        initialSlot={activeAdSlot ?? 'top-banner'}
        existingAd={activeAdSlot ? bannerAds[activeAdSlot] : null}
        onClose={() => setActiveAdSlot(null)}
        onSave={handleSaveBanner}
      />

      <ListingDetailModal
        listing={detailListing}
        isMine={detailListing ? detailListing.owner === ownerId : false}
        isSaved={detailListing ? savedIds.includes(detailListing.id) : false}
        ratingInfo={detailListing ? getRatingInfo(detailListing.id) : null}
        userRating={detailListing ? getUserRating(detailListing.id) : null}
        reportCount={detailListing ? getReportCount(detailListing.id) : 0}
        hasReported={detailListing ? hasReported(detailListing.id) : false}
        onClose={() => setDetailListingId(null)}
        onShare={openListingShare}
        onToggleSave={handleToggleSave}
        onRate={handleRate}
        onReport={handleReport}
        onToast={showToast}
      />

      <ShareModal
        open={sharePayload !== null}
        shareTitle={sharePayload?.title ?? ''}
        shareDescription={sharePayload?.description}
        queryParams={sharePayload?.queryParams ?? {}}
        gitHubConfig={gitHubConfig}
        onUpdateGitHubConfig={setGitHubConfig}
        onClose={() => setSharePayload(null)}
        onToast={showToast}
      />

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#17211E] px-5 py-2.5 text-sm font-medium text-white shadow-lg dark:bg-[#EAF1ED] dark:text-[#0F1613]"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
