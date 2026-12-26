import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { ADMIN_EMAIL, OperationType, db, handleFirestoreError } from '../firebase';
import {
  DAY_MS,
  DEFAULT_AD_DURATION_DAYS,
  clampDurationDays,
  createSeedListings,
} from '../data/bangladeshGeo';
import type {
  AdKind,
  BannerAd,
  BannerSlotId,
  CategoryId,
  ContactMessageRecord,
  Listing,
} from '../types';

export const BANNER_SLOT_IDS: BannerSlotId[] = [
  'top-banner',
  'bottom-left',
  'bottom-right',
];

export const MAX_IMAGE_DATA_LENGTH = 345_000;

function makeId(prefix: string): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${ts}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function clampStr(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function normalizeListingDoc(id: string, data: DocumentData): Listing {
  return {
    id: typeof data.id === 'string' && data.id ? data.id : id,
    kind: data.kind === 'req' ? 'req' : 'offer',
    cat: (['rent', 'move', 'tuition', 'shop', 'other'].includes(data.cat)
      ? data.cat
      : 'other') as CategoryId,
    title: typeof data.title === 'string' ? data.title : '',
    division: typeof data.division === 'string' ? data.division : '',
    district: typeof data.district === 'string' ? data.district : '',
    area: typeof data.area === 'string' ? data.area : '',
    price: typeof data.price === 'number' && Number.isFinite(data.price) ? data.price : 0,
    desc: typeof data.desc === 'string' ? data.desc : '',
    phone: typeof data.phone === 'string' ? data.phone : '',
    ...(typeof data.img === 'string' && data.img ? { img: data.img } : {}),
    owner: typeof data.owner === 'string' ? data.owner : '',
    ...(typeof data.ownerName === 'string' && data.ownerName ? { ownerName: data.ownerName } : {}),
    created: typeof data.created === 'number' ? data.created : Date.now(),
    expires: typeof data.expires === 'number' ? data.expires : Date.now() + 30 * DAY_MS,
    verified: Boolean(data.verified),
    status: data.status === 'hidden' ? 'hidden' : 'active',
    ratingSum: typeof data.ratingSum === 'number' ? data.ratingSum : 0,
    ratingCount: typeof data.ratingCount === 'number' ? data.ratingCount : 0,
    reportCount: typeof data.reportCount === 'number' ? data.reportCount : 0,
  };
}

function normalizeBannerDoc(slotId: BannerSlotId, data: DocumentData): BannerAd {
  return {
    slotId,
    title: typeof data.title === 'string' ? data.title : '',
    subtitle: typeof data.subtitle === 'string' ? data.subtitle : '',
    ctaLabel: typeof data.ctaLabel === 'string' ? data.ctaLabel : 'যোগাযোগ করুন',
    contactOrUrl: typeof data.contactOrUrl === 'string' ? data.contactOrUrl : '',
    ...(typeof data.img === 'string' && data.img ? { img: data.img } : {}),
    days: typeof data.days === 'number' ? data.days : 15,
    created: typeof data.created === 'number' ? data.created : Date.now(),
    active: Boolean(data.active),
  };
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.enabled === true;
  } catch {
    return false;
  }
}

export async function fetchPublicListings(): Promise<Listing[]> {
  try {
    const q = query(
      collection(db, 'listings'),
      where('status', '==', 'active'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => normalizeListingDoc(d.id, d.data()))
      .sort((a, b) => b.created - a.created);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'listings');
  }
}

export async function fetchMyListings(uid: string): Promise<Listing[]> {
  try {
    const q = query(
      collection(db, 'listings'),
      where('owner', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => normalizeListingDoc(d.id, d.data()))
      .sort((a, b) => b.created - a.created);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `listings?owner=${uid}`);
  }
}

export async function fetchAllListingsAdmin(): Promise<Listing[]> {
  try {
    const q = query(collection(db, 'listings'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => normalizeListingDoc(d.id, d.data()))
      .sort((a, b) => b.created - a.created);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'listings');
  }
}

export interface CreateListingInput {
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
  durationDays?: number;
}

export async function createListing(
  input: CreateListingInput,
  user: User
): Promise<Listing> {
  const id = makeId('ad');
  const now = Date.now();
  const durationDays = clampDurationDays(input.durationDays ?? DEFAULT_AD_DURATION_DAYS);
  const expires = now + durationDays * DAY_MS;
  const cleanPhone = input.phone.replace(/\D/g, '');
  const cleanImg = input.img && input.img.length <= MAX_IMAGE_DATA_LENGTH ? input.img : '';
  const ownerName = clampStr(user.displayName || '', 80);

  const payload: Record<string, unknown> = {
    id,
    kind: input.kind,
    cat: input.cat,
    title: clampStr(input.title, 140),
    division: clampStr(input.division, 40),
    district: clampStr(input.district, 40),
    area: clampStr(input.area, 80),
    price: Math.max(0, Math.min(100_000_000, Math.round(input.price))),
    desc: clampStr(input.desc, 1200),
    phone: cleanPhone,
    owner: user.uid,
    created: now,
    createdAt: serverTimestamp(),
    expires,
    verified: false,
    status: 'active',
    ratingSum: 0,
    ratingCount: 0,
    reportCount: 0,
  };

  if (cleanImg) payload.img = cleanImg;
  if (ownerName) payload.ownerName = ownerName;

  try {
    await setDoc(doc(db, 'listings', id), payload);
    return {
      id,
      kind: input.kind,
      cat: input.cat,
      title: String(payload.title),
      division: String(payload.division),
      district: String(payload.district),
      area: String(payload.area),
      price: Number(payload.price),
      desc: String(payload.desc),
      phone: cleanPhone,
      ...(cleanImg ? { img: cleanImg } : {}),
      owner: user.uid,
      ...(ownerName ? { ownerName } : {}),
      created: now,
      expires,
      verified: false,
      status: 'active',
      ratingSum: 0,
      ratingCount: 0,
      reportCount: 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `listings/${id}`);
  }
}

export interface UpdateListingInput {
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
  durationDays?: number;
}

export async function updateListing(
  id: string,
  input: UpdateListingInput
): Promise<Partial<Listing>> {
  const cleanPhone = input.phone.replace(/\D/g, '');
  const cleanImg = input.img && input.img.length <= MAX_IMAGE_DATA_LENGTH ? input.img : '';

  const payload: Record<string, unknown> = {
    kind: input.kind,
    cat: input.cat,
    title: clampStr(input.title, 140),
    division: clampStr(input.division, 40),
    district: clampStr(input.district, 40),
    area: clampStr(input.area, 80),
    price: Math.max(0, Math.min(100_000_000, Math.round(input.price))),
    desc: clampStr(input.desc, 1200),
    phone: cleanPhone,
    updatedAt: serverTimestamp(),
  };

  if (cleanImg) {
    payload.img = cleanImg;
  } else {
    payload.img = deleteField();
  }

  let nextExpires: number | undefined;
  if (typeof input.durationDays === 'number' && Number.isFinite(input.durationDays)) {
    nextExpires = Date.now() + clampDurationDays(input.durationDays) * DAY_MS;
    payload.expires = nextExpires;
  }

  try {
    await updateDoc(doc(db, 'listings', id), payload);
    return {
      kind: input.kind,
      cat: input.cat,
      title: String(payload.title),
      division: String(payload.division),
      district: String(payload.district),
      area: String(payload.area),
      price: Number(payload.price),
      desc: String(payload.desc),
      phone: cleanPhone,
      img: cleanImg || undefined,
      ...(nextExpires !== undefined ? { expires: nextExpires } : {}),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `listings/${id}`);
  }
}

export async function renewListing(
  id: string,
  durationDays = DEFAULT_AD_DURATION_DAYS
): Promise<number> {
  const nextExpires = Date.now() + clampDurationDays(durationDays) * DAY_MS;
  try {
    await updateDoc(doc(db, 'listings', id), {
      expires: nextExpires,
      updatedAt: serverTimestamp(),
    });
    return nextExpires;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `listings/${id}`);
  }
}

export async function deleteListing(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'listings', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `listings/${id}`);
  }
}

export async function fetchUserListingFeedback(
  listingId: string,
  uid: string
): Promise<{ userRating: number | null; hasReported: boolean }> {
  try {
    const [ratingSnap, reportSnap] = await Promise.all([
      getDoc(doc(db, 'listings', listingId, 'ratings', uid)),
      getDoc(doc(db, 'listings', listingId, 'reports', uid)),
    ]);
    return {
      userRating:
        ratingSnap.exists() && typeof ratingSnap.data()?.stars === 'number'
          ? ratingSnap.data().stars
          : null,
      hasReported: reportSnap.exists(),
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `listings/${listingId}/ratings/${uid}`
    );
  }
}

export async function submitRatingAtomic(
  listingId: string,
  uid: string,
  stars: number
): Promise<{ ratingSum: number; ratingCount: number }> {
  const clampedStars = Math.max(1, Math.min(5, Math.round(stars)));
  const listingRef = doc(db, 'listings', listingId);
  const ratingRef = doc(db, 'listings', listingId, 'ratings', uid);

  try {
    const [listingSnap, existingRatingSnap] = await Promise.all([
      getDoc(listingRef),
      getDoc(ratingRef),
    ]);

    if (!listingSnap.exists()) {
      throw new Error('LISTING_NOT_FOUND');
    }
    if (existingRatingSnap.exists()) {
      throw new Error('ALREADY_RATED');
    }

    const currentData = listingSnap.data();
    const nextSum = (typeof currentData.ratingSum === 'number' ? currentData.ratingSum : 0) + clampedStars;
    const nextCount = (typeof currentData.ratingCount === 'number' ? currentData.ratingCount : 0) + 1;

    const batch = writeBatch(db);
    batch.set(ratingRef, {
      adId: listingId,
      userId: uid,
      stars: clampedStars,
      createdAt: serverTimestamp(),
    });
    batch.update(listingRef, {
      ratingSum: nextSum,
      ratingCount: nextCount,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return { ratingSum: nextSum, ratingCount: nextCount };
  } catch (error) {
    if (error instanceof Error && (error.message === 'ALREADY_RATED' || error.message === 'LISTING_NOT_FOUND')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `listings/${listingId}/ratings/${uid}`);
  }
}

export async function submitReportAtomic(
  listingId: string,
  uid: string
): Promise<{ reportCount: number; status: 'active' | 'hidden' }> {
  const listingRef = doc(db, 'listings', listingId);
  const reportRef = doc(db, 'listings', listingId, 'reports', uid);

  try {
    const [listingSnap, existingReportSnap] = await Promise.all([
      getDoc(listingRef),
      getDoc(reportRef),
    ]);

    if (!listingSnap.exists()) {
      throw new Error('LISTING_NOT_FOUND');
    }
    if (existingReportSnap.exists()) {
      throw new Error('ALREADY_REPORTED');
    }

    const currentData = listingSnap.data();
    const currentStatus: 'active' | 'hidden' =
      currentData.status === 'hidden' ? 'hidden' : 'active';
    const nextCount =
      (typeof currentData.reportCount === 'number' ? currentData.reportCount : 0) + 1;
    const nextStatus: 'active' | 'hidden' = nextCount >= 3 ? 'hidden' : currentStatus;

    const batch = writeBatch(db);
    batch.set(reportRef, {
      adId: listingId,
      userId: uid,
      createdAt: serverTimestamp(),
    });
    batch.update(listingRef, {
      reportCount: nextCount,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return { reportCount: nextCount, status: nextStatus };
  } catch (error) {
    if (error instanceof Error && (error.message === 'ALREADY_REPORTED' || error.message === 'LISTING_NOT_FOUND')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `listings/${listingId}/reports/${uid}`);
  }
}

export async function adminToggleVerify(id: string, verified: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'listings', id), {
      verified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `listings/${id}`);
  }
}

export async function adminSetListingStatus(
  id: string,
  status: 'active' | 'hidden'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'listings', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `listings/${id}`);
  }
}

export async function adminClearReports(id: string): Promise<void> {
  try {
    const reportsSnap = await getDocs(
      query(collection(db, 'listings', id, 'reports'), limit(50))
    );
    const batch = writeBatch(db);
    reportsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.update(doc(db, 'listings', id), {
      reportCount: 0,
      status: 'active',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `listings/${id}/reports`);
  }
}

export async function seedDemoListingsAdmin(user: User): Promise<Listing[]> {
  try {
    const seeds = createSeedListings();
    const batch = writeBatch(db);
    const createdList: Listing[] = [];
    const ownerName = clampStr(user.displayName || 'Lagbe 360° অ্যাডমিন', 80);

    seeds.forEach((seed) => {
      const id = seed.id.replace(/[^a-zA-Z0-9_-]/g, '');
      const cleanImg = seed.img && seed.img.length <= MAX_IMAGE_DATA_LENGTH ? seed.img : '';
      const payload: Record<string, unknown> = {
        id,
        kind: seed.kind,
        cat: seed.cat,
        title: clampStr(seed.title, 140),
        division: clampStr(seed.division, 40),
        district: clampStr(seed.district, 40),
        area: clampStr(seed.area, 80),
        price: seed.price,
        desc: clampStr(seed.desc, 1200),
        phone: seed.phone,
        owner: user.uid,
        ownerName,
        created: seed.created,
        createdAt: serverTimestamp(),
        expires: seed.expires,
        verified: seed.verified,
        status: 'active',
        ratingSum: 0,
        ratingCount: 0,
        reportCount: 0,
      };
      if (cleanImg) payload.img = cleanImg;

      batch.set(doc(db, 'listings', id), payload);
      createdList.push({
        ...seed,
        id,
        owner: user.uid,
        ownerName,
        status: 'active',
        ratingSum: 0,
        ratingCount: 0,
        reportCount: 0,
      });
    });

    await batch.commit();
    return createdList.sort((a, b) => b.created - a.created);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'listings');
  }
}

export async function fetchBanners(): Promise<Record<BannerSlotId, BannerAd | null>> {
  const result: Record<BannerSlotId, BannerAd | null> = {
    'top-banner': null,
    'bottom-left': null,
    'bottom-right': null,
  };
  try {
    const snaps = await Promise.all(
      BANNER_SLOT_IDS.map((slotId) => getDoc(doc(db, 'banners', slotId)))
    );
    snaps.forEach((snap, idx) => {
      const slotId = BANNER_SLOT_IDS[idx];
      if (snap.exists()) {
        result[slotId] = normalizeBannerDoc(slotId, snap.data());
      }
    });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'banners');
  }
}

export async function saveBanner(banner: BannerAd): Promise<BannerAd> {
  const cleanImg = banner.img && banner.img.length <= MAX_IMAGE_DATA_LENGTH ? banner.img : '';
  const payload: Record<string, unknown> = {
    slotId: banner.slotId,
    title: clampStr(banner.title, 120),
    subtitle: clampStr(banner.subtitle, 240),
    ctaLabel: clampStr(banner.ctaLabel || 'যোগাযোগ করুন', 40),
    contactOrUrl: clampStr(banner.contactOrUrl, 200),
    days: Math.max(1, Math.min(365, Math.round(banner.days || 15))),
    created: banner.created || Date.now(),
    updatedAt: serverTimestamp(),
    active: Boolean(banner.active),
  };
  if (cleanImg) payload.img = cleanImg;

  try {
    await setDoc(doc(db, 'banners', banner.slotId), payload);
    return {
      slotId: banner.slotId,
      title: String(payload.title),
      subtitle: String(payload.subtitle),
      ctaLabel: String(payload.ctaLabel),
      contactOrUrl: String(payload.contactOrUrl),
      ...(cleanImg ? { img: cleanImg } : {}),
      days: Number(payload.days),
      created: Number(payload.created),
      active: Boolean(payload.active),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `banners/${banner.slotId}`);
  }
}

export async function removeBanner(slotId: BannerSlotId): Promise<void> {
  try {
    await deleteDoc(doc(db, 'banners', slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `banners/${slotId}`);
  }
}

export async function submitContactMessage(input: {
  name: string;
  contact: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = makeId('msg');
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      id,
      name: clampStr(input.name, 80),
      contact: clampStr(input.contact, 120),
      subject: clampStr(input.subject, 100),
      message: clampStr(input.message, 1500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contactMessages/${id}`);
  }
}

export async function fetchContactMessages(): Promise<ContactMessageRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'contactMessages'), limit(50)));
    const rows = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: typeof data.id === 'string' && data.id ? data.id : d.id,
        name: typeof data.name === 'string' ? data.name : '',
        contact: typeof data.contact === 'string' ? data.contact : '',
        subject: typeof data.subject === 'string' ? data.subject : '',
        message: typeof data.message === 'string' ? data.message : '',
        createdAt: data.createdAt,
      };
    });
    return rows.sort((a, b) => {
      const ta =
        a.createdAt && typeof (a.createdAt as { toMillis?: () => number }).toMillis === 'function'
          ? (a.createdAt as { toMillis: () => number }).toMillis()
          : 0;
      const tb =
        b.createdAt && typeof (b.createdAt as { toMillis?: () => number }).toMillis === 'function'
          ? (b.createdAt as { toMillis: () => number }).toMillis()
          : 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contactMessages');
  }
}

export async function deleteContactMessage(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'contactMessages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `contactMessages/${id}`);
  }
}

export function extractReadableFirestoreError(error: unknown): string {
  if (error instanceof Error) {
    if (error.message === 'ALREADY_RATED') {
      return 'আপনি এই বিজ্ঞাপনে আগেই রেটিং দিয়েছেন।';
    }
    if (error.message === 'ALREADY_REPORTED') {
      return 'আপনি এই বিজ্ঞাপনে আগেই রিপোর্ট করেছেন।';
    }
    if (error.message === 'LISTING_NOT_FOUND') {
      return 'বিজ্ঞাপনটি আর পাওয়া যাচ্ছে না।';
    }
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string | null;
        authInfo?: {
          userId?: string | null;
          email?: string | null;
          emailVerified?: boolean | null;
        };
      };
      const rawErr = parsed.error || '';
      const detail = [
        parsed.operationType,
        parsed.path,
        parsed.authInfo?.userId ? `uid:${parsed.authInfo.userId.slice(0, 6)}` : 'signed-out',
        parsed.authInfo?.emailVerified === false ? 'email-unverified' : '',
      ]
        .filter(Boolean)
        .join(' · ');

      if (
        rawErr.includes('permission-denied') ||
        rawErr.includes('Missing or insufficient permissions')
      ) {
        if (parsed.authInfo?.emailVerified === false) {
          return `আপনার অ্যাকাউন্টের ইমেইল ভেরিফায়েড নয় (${detail})। ভেরিফায়েড Gmail দিয়ে লগইন করুন।`;
        }
        return `এই কাজটি করার অনুমতি নেই (${detail})। দয়া করে সঠিক অ্যাকাউন্ট দিয়ে লগইন করুন।`;
      }
      if (rawErr.includes('offline')) {
        return 'ইন্টারনেট সংযোগ পরীক্ষা করুন।';
      }
      if (rawErr.includes('Quota exceeded')) {
        return 'আজকের ডাটাবেজ ফ্রি লিমিট শেষ হয়েছে। আগামীকাল আবার চেষ্টা করুন।';
      }
      if (rawErr) {
        return `সার্ভার ত্রুটি (${detail}): ${rawErr.slice(0, 80)}`;
      }
    } catch {
      // Fall through
    }
  }
  return 'সার্ভারে সংযোগ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
}
