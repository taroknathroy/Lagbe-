import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowRight,
  Eye,
  Flag,
  Handshake,
  Loader2,
  LogIn,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  adminClearReports,
  adminSetListingStatus,
  adminToggleVerify,
  checkIsAdmin,
  createListing,
  deleteContactMessage,
  deleteListing,
  extractReadableFirestoreError,
  fetchAllListingsAdmin,
  fetchBanners,
  fetchContactMessages,
  fetchMyListings,
  fetchPublicListings,
  fetchUserListingFeedback,
  removeBanner,
  renewListing,
  saveBanner,
  seedDemoListingsAdmin,
  submitContactMessage,
  submitRatingAtomic,
  submitReportAtomic,
  updateListing,
  type CreateListingInput,
} from './services/firestoreService';
import type {
  AdKind,
  BannerAd,
  BannerSlotId,
  CategoryId,
  ContactMessageRecord,
  Listing,
  RoleMode,
  SortMode,
  ViewMode,
} from './types';
import {
  BANGLADESH_GEO,
  CATEGORIES,
  DEFAULT_AD_DURATION_DAYS,
  assetUrl,
  clampDurationDays,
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
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';

const STORAGE_KEYS = {
  saved: 'lagbe_saved_v1',
  github: 'lagbe_github_config_v1',
  theme: 'lagbe_theme',
};

const EMPTY_BANNERS: Record<BannerSlotId, BannerAd | null> = {
  'top-banner': null,
  'bottom-left': null,
  'bottom-right': null,
};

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

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mergeListingsById(...groups: Listing[][]): Listing[] {
  const map = new Map<string, Listing>();
  for (const group of groups) {
    for (const item of group) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.created - a.created);
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<{
    code: string;
    message: string;
    hostname?: string;
    showCopyUrl?: boolean;
  } | null>(null);

  const [listings, setListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [submitPostError, setSubmitPostError] = useState<string | null>(null);
  const [seedingDemo, setSeedingDemo] = useState(false);

  const [userRatingsMap, setUserRatingsMap] = useState<Record<string, number>>({});
  const [userReportsMap, setUserReportsMap] = useState<Record<string, boolean>>({});
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);

  const [savedIds, setSavedIds] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.saved, [])
  );
  const [bannerAds, setBannerAds] = useState<Record<BannerSlotId, BannerAd | null>>(EMPTY_BANNERS);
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
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [deleteTargetListing, setDeleteTargetListing] = useState<Listing | null>(null);
  const [deletingListing, setDeletingListing] = useState(false);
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

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedIds));
    } catch {
      // Ignore quota errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.github, JSON.stringify(gitHubConfig));
    } catch {
      // Ignore
    }
  }, [gitHubConfig]);

  // Initial public feed & banners load
  useEffect(() => {
    let active = true;
    async function loadPublic() {
      setLoadingListings(true);
      try {
        const [publicRows, remoteBanners] = await Promise.all([
          fetchPublicListings(),
          fetchBanners(),
        ]);
        if (!active) return;
        setListings((prev) => mergeListingsById(publicRows, prev));
        setBannerAds(remoteBanners);
      } catch (error) {
        if (!active) return;
        showToast(extractReadableFirestoreError(error));
      } finally {
        if (active) setLoadingListings(false);
      }
    }
    void loadPublic();
    return () => {
      active = false;
    };
  }, [showToast]);

  // Auth listener & role-scoped Firestore hydration
  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setUserRatingsMap({});
      setUserReportsMap({});

      if (!nextUser) {
        setIsAdmin(false);
        setContactMessages([]);
        setAuthReady(true);
        setView((prev) => (prev === 'admin' || prev === 'mine' ? 'feed' : prev));
        try {
          const publicRows = await fetchPublicListings();
          if (active) setListings(publicRows);
        } catch {
          // Keep current list on transient offline state
        }
        return;
      }

      try {
        const adminFlag = await checkIsAdmin(nextUser);
        if (!active) return;
        setIsAdmin(adminFlag);
        setAuthError(null);
        setAuthReady(true);

        if (adminFlag) {
          const [allRows, inbox] = await Promise.all([
            fetchAllListingsAdmin(),
            fetchContactMessages(),
          ]);
          if (!active) return;
          setListings(allRows);
          setContactMessages(inbox);
        } else {
          const [publicRows, mineRows] = await Promise.all([
            fetchPublicListings(),
            fetchMyListings(nextUser.uid),
          ]);
          if (!active) return;
          setListings(mergeListingsById(publicRows, mineRows));
          setContactMessages([]);
        }
      } catch (error) {
        if (active) showToast(extractReadableFirestoreError(error));
      } finally {
        if (active) setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [showToast]);

  // Hydrate per-user rating & report state when opening a listing detail modal
  useEffect(() => {
    if (!detailListingId || !user) return;
    const target = listings.find((l) => l.id === detailListingId);
    if (!target || target.owner === user.uid) return;

    let active = true;
    fetchUserListingFeedback(detailListingId, user.uid)
      .then((feedback) => {
        if (!active) return;
        if (feedback.userRating !== null) {
          setUserRatingsMap((prev) => ({
            ...prev,
            [detailListingId]: feedback.userRating as number,
          }));
        }
        if (feedback.hasReported) {
          setUserReportsMap((prev) => ({ ...prev, [detailListingId]: true }));
        }
      })
      .catch(() => {
        // Non-blocking feedback lookup
      });

    return () => {
      active = false;
    };
  }, [detailListingId, user, listings]);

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

  const handleSignIn = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthError(null);
      showToast('সফলভাবে Google অ্যাকাউন্টে লগইন হয়েছে');
    } catch (error) {
      const code = (error as { code?: string })?.code ?? 'unknown';
      const hostname =
        typeof window !== 'undefined' ? window.location.hostname : '';
      console.error('Firebase Auth Sign-In Error:', code, error);

      if (code === 'auth/unauthorized-domain') {
        const msg = `এই ডোমেইনটি (${hostname}) Firebase Authorized Domains-এ যুক্ত নেই। Firebase Console → Authentication → Settings → Authorized domains-এ এটি যোগ করুন।`;
        setAuthError({ code, message: msg, hostname });
        showToast('ডোমেইনটি Authorized Domains-এ যুক্ত করুন');
      } else if (code === 'auth/popup-blocked') {
        const msg =
          'ব্রাউজার লগইন পপআপ ব্লক করেছে। ব্রাউজার সেটিংস থেকে Pop-ups অনুমতি দিন অথবা নিচের বাটনে লিংক কপি করে সরাসরি Chrome-এর নতুন ট্যাবে খুলুন।';
        setAuthError({ code, message: msg, showCopyUrl: true });
        showToast('ব্রাউজার লগইন পপআপ ব্লক করেছে');
      } else if (code === 'auth/operation-not-supported-in-this-environment') {
        const msg =
          'এই ইন-অ্যাপ ব্রাউজার বা প্রিভিউতে পপআপ লগইন সমর্থিত নয়। লিংক কপি করে সরাসরি Chrome-এর নতুন ট্যাবে খুলে লগইন করুন।';
        setAuthError({ code, message: msg, showCopyUrl: true });
        showToast('সরাসরি Chrome-এ খুলে লগইন করুন');
      } else if (code === 'auth/operation-not-allowed') {
        const msg =
          'Firebase Console-এ Google Sign-in চালু (Enable) করা নেই। Authentication → Sign-in method থেকে Google চালু করুন।';
        setAuthError({ code, message: msg });
        showToast('Firebase-এ Google Sign-in চালু নেই');
      } else if (code === 'auth/network-request-failed') {
        const msg =
          'ইন্টারনেট সংযোগ বা নেটওয়ার্ক সমস্যার কারণে Google লগইন করা যায়নি। আবার চেষ্টা করুন।';
        setAuthError({ code, message: msg });
        showToast('নেটওয়ার্ক সমস্যা হয়েছে');
      } else if (code === 'auth/web-storage-unsupported') {
        const msg =
          'ব্রাউজারের কুকি বা স্টোরেজ বন্ধ থাকায় লগইন হচ্ছে না। কুকি চালু করে আবার চেষ্টা করুন।';
        setAuthError({ code, message: msg });
        showToast('ব্রাউজারে কুকি চালু করুন');
      } else if (code === 'auth/popup-closed-by-user') {
        const msg = 'লগইন পপআপটি সম্পূর্ণ হওয়ার আগেই বন্ধ হয়ে গেছে। আবার চেষ্টা করুন।';
        setAuthError({ code, message: msg });
        showToast('লগইন পপআপ বন্ধ হয়েছে');
      } else if (code === 'auth/cancelled-popup-request') {
        const msg = 'আগের লগইন অনুরোধ বাতিল হয়েছে। আবার বাটনে চাপ দিন।';
        setAuthError({ code, message: msg });
        showToast('লগইন বাতিল হয়েছে');
      } else if (code === 'auth/internal-error') {
        const msg =
          'Google লগইনে অভ্যন্তরীণ ত্রুটি হয়েছে। লিংকটি কপি করে সরাসরি Chrome-এর নতুন ট্যাবে খুলে চেষ্টা করুন।';
        setAuthError({ code, message: msg, showCopyUrl: true });
        showToast('লগইন ত্রুটি হয়েছে');
      } else {
        const msg = `লগইন করা যায়নি (${code})। সরাসরি Chrome-এ খুলে অথবা আবার চেষ্টা করুন।`;
        setAuthError({ code, message: msg, showCopyUrl: true });
        showToast(`লগইন ব্যর্থ (${code})`);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const copyAuthText = async (text: string, toastText: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(toastText);
    } catch {
      showToast(text);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      showToast('সফলভাবে লগআউট হয়েছে');
    } catch {
      showToast('লগআউট করতে সমস্যা হয়েছে');
    } finally {
      setAuthBusy(false);
    }
  };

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

  const getReportCount = (itemOrId: Listing | string) => {
    const item = typeof itemOrId === 'string' ? listings.find((l) => l.id === itemOrId) : itemOrId;
    return item?.reportCount ?? 0;
  };

  const hasReported = (id: string) => Boolean(userReportsMap[id]);

  const getRatingInfo = (item: Listing) => {
    const count = item.ratingCount ?? 0;
    if (count <= 0) return null;
    const sum = item.ratingSum ?? 0;
    return { avg: sum / count, count };
  };

  const getUserRating = (id: string) =>
    Object.prototype.hasOwnProperty.call(userRatingsMap, id) ? userRatingsMap[id] : null;

  const currentUid = user?.uid ?? null;

  const isVisibleInPublicFeed = (item: Listing) => {
    const isMine = currentUid !== null && item.owner === currentUid;
    if (item.expires < Date.now() && !isMine && !isAdmin) return false;
    if (item.status === 'hidden' && !isMine && !isAdmin) return false;
    if ((item.reportCount ?? 0) >= 3 && !isMine && !isAdmin) return false;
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
        if (!currentUid || item.owner !== currentUid) return;
      } else if (view === 'saved') {
        if (!savedIds.includes(item.id)) return;
      } else {
        if (item.kind !== wantKind || !isVisibleInPublicFeed(item)) return;
      }
      counts.all += 1;
      counts[item.cat] = (counts[item.cat] ?? 0) + 1;
    });

    return counts;
  }, [listings, view, wantKind, currentUid, isAdmin, savedIds]);

  const filteredListings = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const aq = areaQuery.trim().toLowerCase();

    const list = listings.filter((item) => {
      if (view === 'mine') {
        if (!currentUid || item.owner !== currentUid) return false;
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
        const ra = getRatingInfo(a)?.avg ?? 0;
        const rb = getRatingInfo(b)?.avg ?? 0;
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
    currentUid,
    isAdmin,
    savedIds,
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

  const handleCreateListing = async (input: CreateListingInput): Promise<Listing | null> => {
    if (!user) {
      const msg = 'বিজ্ঞাপন দিতে প্রথমে Google অ্যাকাউন্টে লগইন করুন';
      setSubmitPostError(msg);
      showToast(msg);
      return null;
    }
    setSubmitPostError(null);
    setSubmittingPost(true);
    try {
      const created = await createListing(input, user);
      setListings((prev) => [created, ...prev]);
      const days = clampDurationDays(input.durationDays ?? DEFAULT_AD_DURATION_DAYS);
      setSubmitPostError(null);
      showToast(`আপনার বিজ্ঞাপনটি ${toBnDigits(days)} দিনের জন্য প্রকাশিত হয়েছে`);
      return created;
    } catch (error) {
      const msg = extractReadableFirestoreError(error);
      setSubmitPostError(msg);
      showToast(msg);
      return null;
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleEditListing = (listing: Listing) => {
    if (!user || listing.owner !== user.uid) {
      showToast('শুধুমাত্র বিজ্ঞাপনদাতা নিজের বিজ্ঞাপন সম্পাদনা করতে পারবেন');
      return;
    }
    setDetailListingId(null);
    setSubmitPostError(null);
    setPostPreset(null);
    setEditingListing(listing);
    setIsPostOpen(true);
  };

  const handlePostAdModalSubmit = async (input: CreateListingInput): Promise<boolean> => {
    if (editingListing) {
      if (!user) {
        const msg = 'বিজ্ঞাপন সম্পাদনা করতে লগইন করুন';
        setSubmitPostError(msg);
        showToast(msg);
        return false;
      }
      setSubmitPostError(null);
      setSubmittingPost(true);
      try {
        const patch = await updateListing(editingListing.id, input);
        setListings((prev) =>
          prev.map((item) =>
            item.id === editingListing.id
              ? {
                  ...item,
                  ...patch,
                  ...(patch.img ? { img: patch.img } : { img: undefined }),
                }
              : item
          )
        );
        setIsPostOpen(false);
        setEditingListing(null);
        setSubmitPostError(null);
        showToast('বিজ্ঞাপনটি সফলভাবে আপডেট করা হয়েছে');
        return true;
      } catch (error) {
        const msg = extractReadableFirestoreError(error);
        setSubmitPostError(msg);
        showToast(msg);
        return false;
      } finally {
        setSubmittingPost(false);
      }
    }

    const created = await handleCreateListing(input);
    if (!created) return false;
    setIsPostOpen(false);
    setPostPreset(null);
    setView('feed');
    setRole(created.kind === 'offer' ? 'seek' : 'give');
    setSelectedCat('');
    return true;
  };

  const handleRate = async (adId: string, stars: number) => {
    if (!user) {
      showToast('রেটিং দিতে প্রথমে Google অ্যাকাউন্ট দিয়ে লগইন করুন');
      return;
    }
    try {
      const { ratingSum, ratingCount } = await submitRatingAtomic(adId, user.uid, stars);
      setUserRatingsMap((prev) => ({ ...prev, [adId]: stars }));
      setListings((prev) =>
        prev.map((item) =>
          item.id === adId ? { ...item, ratingSum, ratingCount } : item
        )
      );
      showToast(`${toBnDigits(stars)} স্টার রেটিং দেওয়া হয়েছে`);
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    }
  };

  const handleReport = async (adId: string) => {
    if (!user) {
      showToast('রিপোর্ট করতে প্রথমে Google অ্যাকাউন্ট দিয়ে লগইন করুন');
      return;
    }
    if (hasReported(adId)) return;
    try {
      const { reportCount, status } = await submitReportAtomic(adId, user.uid);
      setUserReportsMap((prev) => ({ ...prev, [adId]: true }));
      setListings((prev) =>
        prev.map((item) =>
          item.id === adId ? { ...item, reportCount, status } : item
        )
      );
      showToast(
        status === 'hidden'
          ? 'রিপোর্ট জমা হয়েছে। ৩টি রিপোর্ট পূর্ণ হওয়ায় বিজ্ঞাপনটি লুকানো হয়েছে।'
          : 'রিপোর্ট জমা হয়েছে। ধন্যবাদ।'
      );
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    }
  };

  const handleRenew = async (adId: string, durationDays = DEFAULT_AD_DURATION_DAYS) => {
    if (!user) {
      showToast('নবায়ন করতে লগইন করুন');
      return;
    }
    const clampedDays = clampDurationDays(durationDays);
    try {
      const expires = await renewListing(adId, clampedDays);
      setListings((prev) =>
        prev.map((item) => (item.id === adId ? { ...item, expires } : item))
      );
      showToast(`বিজ্ঞাপনের মেয়াদ আরও ${toBnDigits(clampedDays)} দিন বাড়ানো হয়েছে`);
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    }
  };

  const requestDeleteListing = (adId: string) => {
    if (!user) {
      showToast('মুছতে লগইন করুন');
      return;
    }
    const target = listings.find((l) => l.id === adId) ?? null;
    if (!target) return;
    setDeleteTargetListing(target);
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTargetListing) return;
    const adId = deleteTargetListing.id;
    setDeletingListing(true);
    try {
      await deleteListing(adId);
      setListings((prev) => prev.filter((item) => item.id !== adId));
      if (detailListingId === adId) setDetailListingId(null);
      setDeleteTargetListing(null);
      showToast('বিজ্ঞাপনটি মুছে ফেলা হয়েছে');
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    } finally {
      setDeletingListing(false);
    }
  };

  const handleToggleVerify = async (adId: string) => {
    if (!isAdmin) return;
    const target = listings.find((l) => l.id === adId);
    if (!target) return;
    const nextVerified = !target.verified;
    try {
      await adminToggleVerify(adId, nextVerified);
      setListings((prev) =>
        prev.map((item) =>
          item.id === adId ? { ...item, verified: nextVerified } : item
        )
      );
      showToast('ভেরিফিকেশন স্ট্যাটাস আপডেট হয়েছে');
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    }
  };

  const handleToggleHide = async (adId: string, nextStatus: 'active' | 'hidden') => {
    if (!isAdmin) return;
    try {
      await adminSetListingStatus(adId, nextStatus);
      setListings((prev) =>
        prev.map((item) =>
          item.id === adId ? { ...item, status: nextStatus } : item
        )
      );
      showToast(nextStatus === 'hidden' ? 'বিজ্ঞাপনটি লুকানো হয়েছে' : 'বিজ্ঞাপনটি পুনরায় দেখানো হচ্ছে');
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    }
  };

  const handleClearReports = async (adId: string) => {
    if (!isAdmin) return;
    try {
      await adminClearReports(adId);
      setUserReportsMap((prev) => {
        const next = { ...prev };
        delete next[adId];
        return next;
      });
      setListings((prev) =>
        prev.map((item) =>
          item.id === adId ? { ...item, reportCount: 0, status: 'active' } : item
        )
      );
      showToast('রিপোর্টগুলো পরিষ্কার করে বিজ্ঞাপনটি সচল করা হয়েছে');
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    }
  };

  const handleSeedDemo = async () => {
    if (!isAdmin || !user) return;
    setSeedingDemo(true);
    try {
      const seeded = await seedDemoListingsAdmin(user);
      setListings((prev) => mergeListingsById(seeded, prev));
      showToast('১০টি নমুনা বিজ্ঞাপন ডাটাবেজে যোগ করা হয়েছে');
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleToggleSave = (adId: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(adId);
      const next = exists ? prev.filter((id) => id !== adId) : [...prev, adId];
      showToast(exists ? 'সেভ তালিকা থেকে সরানো হয়েছে' : 'বিজ্ঞাপনটি সেভ করা হয়েছে');
      return next;
    });
  };

  const handleSaveBanner = async (banner: BannerAd) => {
    if (!isAdmin) {
      showToast('শুধুমাত্র অ্যাডমিন ব্যানার বিজ্ঞাপন পরিবর্তন করতে পারবেন');
      return;
    }
    try {
      const saved = await saveBanner(banner);
      setBannerAds((prev) => ({ ...prev, [saved.slotId]: saved }));
      setActiveAdSlot(null);
      showToast('বিজ্ঞাপন স্পেস আপডেট হয়েছে');
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    }
  };

  const handleToggleBannerActive = async (slotId: BannerSlotId) => {
    if (!isAdmin) return;
    const current = bannerAds[slotId];
    if (!current) return;
    try {
      const updated = await saveBanner({ ...current, active: !current.active });
      setBannerAds((prev) => ({ ...prev, [slotId]: updated }));
      showToast('ব্যানার স্ট্যাটাস পরিবর্তন হয়েছে');
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    }
  };

  const handleRemoveBanner = async (slotId: BannerSlotId) => {
    if (!isAdmin) return;
    try {
      await removeBanner(slotId);
      setBannerAds((prev) => ({ ...prev, [slotId]: null }));
      showToast('বিজ্ঞাপন স্পেসটি খালি করা হয়েছে');
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    }
  };

  const handleSendContactMessage = async (payload: {
    name: string;
    contact: string;
    subject: string;
    message: string;
  }): Promise<boolean> => {
    try {
      await submitContactMessage(payload);
      if (isAdmin) {
        const refreshed = await fetchContactMessages();
        setContactMessages(refreshed);
      }
      return true;
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
      return false;
    }
  };

  const handleDeleteContactMessage = async (id: string) => {
    if (!isAdmin) return;
    try {
      await deleteContactMessage(id);
      setContactMessages((prev) => prev.filter((m) => m.id !== id));
      showToast('বার্তাটি মুছে ফেলা হয়েছে');
    } catch (error) {
      showToast(extractReadableFirestoreError(error));
    }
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
      title: view === 'form' ? 'Lagbe 360° – বিজ্ঞাপন ওয়েব ফর্ম' : 'Lagbe 360° – ভাড়া, ভ্যান ও টিউশন বোর্ড',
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
    if (nextView === 'admin' && !isAdmin) {
      showToast('অ্যাডমিন প্যানেল শুধুমাত্র নির্ধারিত অ্যাডমিনের জন্য সংরক্ষিত');
      return;
    }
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

  const myAdsCount = currentUid
    ? listings.filter((l) => l.owner === currentUid).length
    : 0;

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
          {/* Zone 1: Brand logo (Lagbe 360°) */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setView('feed');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label="Lagbe 360° হোম"
            className="flex h-11 w-[124px] shrink-0 items-center justify-center overflow-hidden rounded-xl transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B134] dark:bg-white dark:px-1.5 dark:shadow-xs"
          >
            <img
              src={assetUrl('assets/aistudio/image_45d02811_462aad55.jpg')}
              alt="Lagbe 360°"
              className="h-[146px] w-[146px] max-w-none shrink-0 object-contain mix-blend-multiply dark:mix-blend-normal"
            />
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
            {isAdmin && (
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
            )}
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

            {/* Account Sign-in Strip */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E9E4] pt-4 dark:border-[#25342E]">
              {!authReady ? (
                <span className="inline-flex items-center gap-2 text-xs text-[#54635D] dark:text-[#98ABA4]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  অ্যাকাউন্ট যাচাই হচ্ছে...
                </span>
              ) : user ? (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#3F4E48] dark:text-[#B8C7C0]">
                  <span className="font-semibold text-[#17211E] dark:text-[#EAF1ED]">
                    {user.displayName || user.email}
                  </span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">
                      · <ShieldCheck className="h-3.5 w-3.5" /> অ্যাডমিন
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#54635D] dark:text-[#98ABA4]">
                  বিজ্ঞাপন দেখা সবার জন্য উন্মুক্ত। পোস্ট, রেটিং বা রিপোর্ট করতে লগইন করুন।
                </p>
              )}

              {authReady && (
                user ? (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleSignOut}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] disabled:opacity-50 whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    লগআউট
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleSignIn}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#0F5C4D] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B4A3E] disabled:opacity-50 whitespace-nowrap dark:bg-[#4FC3A1] dark:text-[#08241B]"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    {authBusy ? 'লগইন হচ্ছে...' : 'Google দিয়ে লগইন'}
                  </button>
                )
              )}
            </div>

            {authError && !user && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-[#E6C5C1] bg-[#FCECEB] px-3.5 py-2.5 text-xs text-[#8D291E] dark:border-[#4D2A26] dark:bg-[#311B18] dark:text-[#FFB3A8]"
              >
                <p className="font-medium leading-relaxed">{authError.message}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {authError.hostname && (
                    <button
                      type="button"
                      onClick={() =>
                        copyAuthText(
                          authError.hostname || '',
                          'ডোমেইনটি কপি হয়েছে'
                        )
                      }
                      className="rounded-lg border border-[#D8A7A1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#8D291E] hover:bg-[#FFF5F4] dark:border-[#6A3630] dark:bg-[#1A100F] dark:text-[#FFB3A8]"
                    >
                      ডোমেইন কপি করুন ({authError.hostname})
                    </button>
                  )}
                  {authError.showCopyUrl && typeof window !== 'undefined' && (
                    <button
                      type="button"
                      onClick={() =>
                        copyAuthText(
                          window.location.href,
                          'সাইটের লিংক কপি হয়েছে — Chrome-এর নতুন ট্যাবে পেস্ট করুন'
                        )
                      }
                      className="rounded-lg border border-[#D8A7A1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#8D291E] hover:bg-[#FFF5F4] dark:border-[#6A3630] dark:bg-[#1A100F] dark:text-[#FFB3A8]"
                    >
                      লিংক কপি করুন (Chrome-এ খুলুন)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setAuthError(null)}
                    className="ml-auto text-[11px] underline underline-offset-2 opacity-80 hover:opacity-100"
                  >
                    বন্ধ করুন
                  </button>
                </div>
              </div>
            )}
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

        {/* Mobile Secondary Nav */}
        <div className="no-scrollbar mb-5 flex items-center gap-2 overflow-x-auto pb-1 pt-3 md:hidden">
          {[
            { id: 'feed' as ViewMode, label: 'সব বিজ্ঞাপন' },
            { id: 'form' as ViewMode, label: 'ওয়েব ফর্ম' },
            { id: 'mine' as ViewMode, label: `আমার বিজ্ঞাপন (${toBnDigits(myAdsCount)})` },
            { id: 'saved' as ViewMode, label: `সেভ করা (${toBnDigits(savedIds.length)})` },
            ...(isAdmin ? [{ id: 'admin' as ViewMode, label: 'অ্যাডমিন' }] : []),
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

        {/* Search & Filter Workbench */}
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

        {/* Top Banner Ad Space */}
        {view === 'feed' && (
          <div className="mt-6">
            <AdSpaceBanner
              slotId="top-banner"
              slotLabel="প্রধান ব্যানার স্পেস"
              dimensionsHint="ওয়াইড ব্যানার · ১২০×৭০ বা ৯৬০×২৪০"
              ad={bannerAds['top-banner']}
              variant="wide"
              isAdmin={isAdmin}
              onBookSlot={(slot) => setActiveAdSlot(slot)}
              onContactAdmin={() => navigateToView('contact')}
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
                    ? 'Lagbe 360° প্ল্যাটফর্মের লক্ষ্য, সুবিধা এবং কার্যপদ্ধতি'
                    : view === 'privacy'
                      ? 'ব্যবহারকারীর তথ্য সুরক্ষা ও বিজ্ঞাপন সংক্রান্ত নীতিমালা'
                      : view === 'contact'
                        ? 'যেকোনো প্রশ্ন, পরামর্শ বা বিজ্ঞাপন স্পেস বুকিংয়ের জন্য যোগাযোগ করুন'
                        : loadingListings
                          ? 'বিজ্ঞাপন লোড হচ্ছে...'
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
          <ContactPage
            onNavigateView={navigateToView}
            onToast={showToast}
            onSendContactMessage={handleSendContactMessage}
          />
        ) : view === 'form' ? (
          <StandaloneWebForm
            initialKind={role === 'seek' ? 'req' : 'offer'}
            isSignedIn={Boolean(user)}
            authBusy={authBusy}
            authErrorMessage={authError?.message ?? null}
            onRequireSignIn={handleSignIn}
            onSubmitListing={handleCreateListing}
            onViewFeed={() => navigateToView('feed')}
            onShareForm={() =>
              setSharePayload({
                title: 'Lagbe 360° – বিজ্ঞাপন জমা দেওয়ার ওয়েব ফর্ম',
                description: 'সরাসরি অনলাইনে নতুন বিজ্ঞাপন জমা দিন',
                queryParams: { view: 'form' },
              })
            }
            onToast={showToast}
          />
        ) : view === 'admin' && isAdmin ? (
          <AdminPanel
            listings={listings}
            bannerAds={bannerAds}
            contactMessages={contactMessages}
            seeding={seedingDemo}
            getReportCount={getReportCount}
            onToggleVerify={handleToggleVerify}
            onToggleHide={handleToggleHide}
            onClearReports={handleClearReports}
            onDelete={requestDeleteListing}
            onDeleteMessage={handleDeleteContactMessage}
            onSeedDemo={handleSeedDemo}
            onEditBanner={(slot) => setActiveAdSlot(slot)}
            onToggleBannerActive={handleToggleBannerActive}
            onRemoveBanner={handleRemoveBanner}
          />
        ) : view === 'mine' && !user ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5CE] bg-white/75 px-6 py-14 text-center dark:border-[#2A3B34] dark:bg-[#16211D]/65">
            <h3 className="text-lg font-semibold text-[#17211E] dark:text-[#EAF1ED]">
              আপনার বিজ্ঞাপন দেখতে লগইন করুন
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#54635D] dark:text-[#98ABA4]">
              Google অ্যাকাউন্ট দিয়ে লগইন করলে শুধু আপনিই আপনার দেওয়া বিজ্ঞাপন নবায়ন বা মুছতে পারবেন।
            </p>
            <button
              type="button"
              onClick={handleSignIn}
              disabled={authBusy}
              className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0F5C4D] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B4A3E] disabled:opacity-50 dark:bg-[#4FC3A1] dark:text-[#08241B]"
            >
              <LogIn className="h-4 w-4" />
              {authBusy ? 'লগইন হচ্ছে...' : 'Google দিয়ে লগইন'}
            </button>
            {authError && (
              <p
                role="alert"
                className="mx-auto mt-4 max-w-md rounded-xl border border-[#E6C5C1] bg-[#FCECEB] px-3.5 py-2.5 text-xs font-medium text-[#8D291E] dark:border-[#4D2A26] dark:bg-[#311B18] dark:text-[#FFB3A8]"
              >
                {authError.message}
              </p>
            )}
          </div>
        ) : loadingListings ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#DCE3DE] bg-white/75 px-6 py-16 text-center dark:border-[#25342E] dark:bg-[#16211D]/65">
            <Loader2 className="h-7 w-7 animate-spin text-[#0F5C4D] dark:text-[#5FD1AF]" />
            <p className="mt-3 text-sm font-medium text-[#54635D] dark:text-[#98ABA4]">
              ডাটাবেজ থেকে সর্বশেষ বিজ্ঞাপন লোড হচ্ছে...
            </p>
          </div>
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
                  : 'অন্য ক্যাটেগরি বা এলাকা বেছে দেখুন, অথবা নিজেই প্রথম বিজ্ঞাপনটি যোগ করুন।'}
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
              {isAdmin && listings.length === 0 && (
                <button
                  type="button"
                  disabled={seedingDemo}
                  onClick={handleSeedDemo}
                  className="min-h-[42px] rounded-xl border border-[#0F5C4D]/40 bg-[#E5F2ED] px-5 py-2 text-sm font-semibold text-[#0F5C4D] transition-colors hover:bg-[#D4EAE1] disabled:opacity-50 dark:border-[#4FC3A1]/40 dark:bg-[#173128] dark:text-[#5FD1AF]"
                >
                  {seedingDemo ? 'নমুনা যোগ হচ্ছে...' : 'অ্যাডমিন: নমুনা বিজ্ঞাপন যোগ করুন'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" aria-live="polite">
            {filteredListings.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                isMine={currentUid !== null && item.owner === currentUid}
                isAdmin={isAdmin}
                isSaved={savedIds.includes(item.id)}
                role={role}
                ratingInfo={getRatingInfo(item)}
                userRating={getUserRating(item.id)}
                reportCount={getReportCount(item)}
                hasReported={hasReported(item.id)}
                onOpenDetail={(l) => setDetailListingId(l.id)}
                onShare={openListingShare}
                onToggleSave={handleToggleSave}
                onRate={handleRate}
                onReport={handleReport}
                onEdit={handleEditListing}
                onRenew={handleRenew}
                onDelete={requestDeleteListing}
                onToast={showToast}
              />
            ))}
          </div>
        )}

        {/* Dual Featured Ad Spaces */}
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
              {isAdmin ? (
                <button
                  type="button"
                  onClick={() => setActiveAdSlot('bottom-left')}
                  className="text-xs font-semibold text-[#0F5C4D] underline-offset-2 hover:underline dark:text-[#5FD1AF]"
                >
                  ব্যানার বিজ্ঞাপন পরিচালনা
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigateToView('contact')}
                  className="text-xs font-semibold text-[#0F5C4D] underline-offset-2 hover:underline dark:text-[#5FD1AF]"
                >
                  স্পন্সরড বিজ্ঞাপনের জন্য যোগাযোগ
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <AdSpaceBanner
                slotId="bottom-left"
                slotLabel="ফিচার্ড স্পেস – বাম"
                dimensionsHint="১৬:৭ ব্যানার স্লট"
                ad={bannerAds['bottom-left']}
                variant="card"
                isAdmin={isAdmin}
                onBookSlot={(slot) => setActiveAdSlot(slot)}
                onContactAdmin={() => navigateToView('contact')}
              />
              <AdSpaceBanner
                slotId="bottom-right"
                slotLabel="ফিচার্ড স্পেস – ডান"
                dimensionsHint="১৬:৭ ব্যানার স্লট"
                ad={bannerAds['bottom-right']}
                variant="card"
                isAdmin={isAdmin}
                onBookSlot={(slot) => setActiveAdSlot(slot)}
                onContactAdmin={() => navigateToView('contact')}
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
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-lg dark:bg-white dark:px-1">
              <img
                src={assetUrl('assets/aistudio/image_45d02811_462aad55.jpg')}
                alt="Lagbe 360°"
                className="h-[104px] w-[104px] max-w-none shrink-0 object-contain mix-blend-multiply dark:mix-blend-normal"
              />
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
          </div>
        </div>
      </footer>

      <PostAdModal
        open={isPostOpen}
        initialKind={postPreset ? postPreset.kind : role === 'seek' ? 'req' : 'offer'}
        initialCat={postPreset ? postPreset.cat : 'rent'}
        editingListing={editingListing}
        isSignedIn={Boolean(user)}
        authBusy={authBusy}
        authErrorMessage={authError?.message ?? null}
        submitting={submittingPost}
        submitError={submitPostError}
        onRequireSignIn={handleSignIn}
        onClose={() => {
          setIsPostOpen(false);
          setPostPreset(null);
          setEditingListing(null);
          setSubmitPostError(null);
        }}
        onSubmit={handlePostAdModalSubmit}
      />

      {isAdmin && (
        <AdSpaceModal
          open={activeAdSlot !== null}
          initialSlot={activeAdSlot ?? 'top-banner'}
          existingAd={activeAdSlot ? bannerAds[activeAdSlot] : null}
          onClose={() => setActiveAdSlot(null)}
          onSave={handleSaveBanner}
        />
      )}

      <ListingDetailModal
        listing={detailListing}
        isMine={Boolean(detailListing && currentUid && detailListing.owner === currentUid)}
        isSaved={detailListing ? savedIds.includes(detailListing.id) : false}
        ratingInfo={detailListing ? getRatingInfo(detailListing) : null}
        userRating={detailListing ? getUserRating(detailListing.id) : null}
        reportCount={detailListing ? getReportCount(detailListing) : 0}
        hasReported={detailListing ? hasReported(detailListing.id) : false}
        onClose={() => setDetailListingId(null)}
        onShare={openListingShare}
        onToggleSave={handleToggleSave}
        onRate={handleRate}
        onReport={handleReport}
        onEdit={handleEditListing}
        onDelete={requestDeleteListing}
        onToast={showToast}
      />

      <ConfirmDeleteModal
        open={deleteTargetListing !== null}
        title={deleteTargetListing?.title ?? ''}
        deleting={deletingListing}
        onCancel={() => {
          if (!deletingListing) setDeleteTargetListing(null);
        }}
        onConfirm={handleConfirmDelete}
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
          className="fixed bottom-5 left-1/2 z-[70] max-w-[92vw] -translate-x-1/2 rounded-xl bg-[#17211E] px-5 py-2.5 text-center text-sm font-medium text-white shadow-lg dark:bg-[#EAF1ED] dark:text-[#0F1613]"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
