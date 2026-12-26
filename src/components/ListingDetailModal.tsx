import { useEffect, useState } from 'react';
import {
  Bookmark,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Flag,
  MapPin,
  Pencil,
  Phone,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { Listing } from '../types';
import { DAY_MS, formatPriceBn, getCategoryMeta, toBnDigits } from '../data/bangladeshGeo';
import { CategoryVisualFallback } from './CategoryVisualFallback';

interface ListingDetailModalProps {
  listing: Listing | null;
  isMine: boolean;
  isSaved: boolean;
  ratingInfo: { avg: number; count: number } | null;
  userRating: number | null;
  reportCount: number;
  hasReported: boolean;
  onClose: () => void;
  onShare: (listing: Listing) => void;
  onToggleSave: (id: string) => void;
  onRate: (id: string, stars: number) => void;
  onReport: (id: string) => void;
  onEdit: (listing: Listing) => void;
  onDelete: (id: string) => void;
  onToast: (msg: string) => void;
}

export function ListingDetailModal({
  listing,
  isMine,
  isSaved,
  ratingInfo,
  userRating,
  reportCount,
  hasReported,
  onClose,
  onShare,
  onToggleSave,
  onRate,
  onReport,
  onEdit,
  onDelete,
  onToast,
}: ListingDetailModalProps) {
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setImgError(false);
    setCopied(false);
  }, [listing?.id]);

  useEffect(() => {
    if (!listing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [listing, onClose]);

  if (!listing) return null;

  const catMeta = getCategoryMeta(listing.cat);
  const daysLeft = Math.ceil((listing.expires - Date.now()) / DAY_MS);
  const locationLine = [listing.area, listing.district, listing.division].filter(Boolean).join(', ');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(listing.phone);
      setCopied(true);
      onToast('ফোন নম্বর কপি হয়েছে');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast(toBnDigits(listing.phone));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DCE3DE] bg-white shadow-xl dark:border-[#26352F] dark:bg-[#16211D]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EDF1EE] dark:bg-[#1D2B25]">
          {listing.img && !imgError ? (
            <img
              src={listing.img}
              alt={listing.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <CategoryVisualFallback
              cat={listing.cat}
              area={listing.area}
              district={listing.district}
            />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="absolute top-3.5 right-3.5 flex h-10 w-10 items-center justify-center rounded-xl bg-white/90 text-[#17211E] shadow-xs backdrop-blur-xs transition-colors hover:bg-white dark:bg-[#111A16]/85 dark:text-[#EAF1ED]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#54635D] dark:text-[#98ABA4]">
            <span className="font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">{catMeta.name}</span>
            <span aria-hidden="true">·</span>
            <span className={listing.kind === 'req' ? 'font-medium text-[#9A6700] dark:text-[#F2B134]' : ''}>
              {listing.kind === 'req' ? 'খুঁজছেন (রিকোয়েস্ট)' : 'দিচ্ছেন (অফার)'}
            </span>
            {listing.verified && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#0F5C4D] dark:text-[#5FD1AF]">
                  <CheckCircle2 className="h-4 w-4" />
                  ভেরিফাইড বিজ্ঞাপন
                </span>
              </>
            )}
          </div>

          <div className="mt-2.5 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <h2
              id="detail-modal-title"
              className="text-2xl font-bold leading-snug text-[#17211E] dark:text-[#EAF1ED]"
            >
              {listing.title}
            </h2>
            <div className="shrink-0 sm:text-right">
              <span className="tabular-nums text-2xl font-bold text-[#0F5C4D] dark:text-[#5FD1AF]">
                ৳{formatPriceBn(listing.price)}
              </span>
              {catMeta.unit && (
                <span className="ml-1 text-sm text-[#54635D] dark:text-[#98ABA4]">
                  {catMeta.unit}
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl bg-[#F5F8F6] p-4 text-sm dark:bg-[#111A16] sm:grid-cols-2">
            <div className="flex items-center gap-2 text-[#2F3D37] dark:text-[#D1DDD7]">
              <MapPin className="h-4 w-4 shrink-0 text-[#0F5C4D] dark:text-[#4FC3A1]" />
              <span>{locationLine}</span>
            </div>
            <div className="flex items-center gap-2 tabular-nums text-[#2F3D37] dark:text-[#D1DDD7]">
              <CalendarClock className="h-4 w-4 shrink-0 text-[#0F5C4D] dark:text-[#4FC3A1]" />
              <span>{daysLeft > 0 ? `আরও ${toBnDigits(daysLeft)} দিন সচল থাকবে` : 'মেয়াদ শেষ'}</span>
            </div>
          </div>

          <div className="mt-5">
            <h3 className="text-sm font-semibold text-[#17211E] dark:text-[#EAF1ED]">বিস্তারিত</h3>
            <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-[#43514B] dark:text-[#B4C3BC]">
              {listing.desc || 'কোনো অতিরিক্ত বিবরণ দেওয়া হয়নি।'}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#DCE3DE] bg-[#F9FBF9] p-4 dark:border-[#26352F] dark:bg-[#121B17] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs text-[#54635D] dark:text-[#98ABA4]">সরাসরি যোগাযোগ নম্বর</div>
              <div className="mt-0.5 tabular-nums text-xl font-bold text-[#0F5C4D] dark:text-[#5FD1AF]">
                {toBnDigits(listing.phone)}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:${listing.phone.replace(/\D/g, '')}`}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0F5C4D] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B4A3E] whitespace-nowrap dark:bg-[#4FC3A1] dark:text-[#08241B]"
              >
                <Phone className="h-4 w-4" />
                কল করুন
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3.5 py-2 text-sm font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#16211D] dark:text-[#EAF1ED]"
              >
                {copied ? <Check className="h-4 w-4 text-[#0F5C4D] dark:text-[#4FC3A1]" /> : <Copy className="h-4 w-4" />}
                {copied ? 'কপি হয়েছে' : 'নম্বর কপি'}
              </button>
              <button
                type="button"
                onClick={() => onToggleSave(listing.id)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3.5 py-2 text-sm font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#16211D] dark:text-[#EAF1ED]"
              >
                <Bookmark
                  className={`h-4 w-4 ${isSaved ? 'fill-[#0F5C4D] text-[#0F5C4D] dark:fill-[#4FC3A1] dark:text-[#4FC3A1]' : ''}`}
                />
                {isSaved ? 'সেভ করা' : 'সেভ'}
              </button>
              <button
                type="button"
                onClick={() => onShare(listing)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3.5 py-2 text-sm font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#16211D] dark:text-[#EAF1ED]"
              >
                <Share2 className="h-4 w-4 text-[#0F5C4D] dark:text-[#4FC3A1]" />
                শেয়ার
              </button>
            </div>
          </div>

          {isMine ? (
            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E8ECE9] pt-4 dark:border-[#25342E]">
              <button
                type="button"
                onClick={() => onEdit(listing)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0F5C4D]/35 bg-[#E5F2ED] px-4 py-2 text-sm font-semibold text-[#0F5C4D] transition-colors hover:bg-[#D4EAE1] whitespace-nowrap dark:border-[#4FC3A1]/40 dark:bg-[#19332A] dark:text-[#5FD1AF] dark:hover:bg-[#204237]"
              >
                <Pencil className="h-4 w-4" />
                বিজ্ঞাপন এডিট করুন
              </button>
              <button
                type="button"
                onClick={() => onDelete(listing.id)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E6C5C1] px-4 py-2 text-sm font-semibold text-[#B83B2E] transition-colors hover:bg-[#FCECEB] whitespace-nowrap dark:border-[#4D2A26] dark:text-[#FF8A7A] dark:hover:bg-[#311B18]"
              >
                <Trash2 className="h-4 w-4" />
                মুছুন
              </button>
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#E8ECE9] pt-4 dark:border-[#25342E]">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[#43514B] dark:text-[#A4B5AE]">
                  রেটিং দিন:
                </span>
                <div className="flex items-center gap-1" role="group" aria-label="রেটিং স্টার">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (userRating ?? 0) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        disabled={userRating !== null}
                        onClick={() => onRate(listing.id, star)}
                        aria-label={`${toBnDigits(star)} স্টার`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-[#F7EEDB] disabled:cursor-not-allowed disabled:hover:bg-transparent dark:hover:bg-[#2B2415]"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            active
                              ? 'fill-[#F2B134] text-[#F2B134]'
                              : 'text-[#9BA8A2] dark:text-[#5E7069]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                {userRating !== null && (
                  <span className="ml-1 text-xs font-medium text-[#0F5C4D] dark:text-[#5FD1AF]">
                    (আপনার রেটিং: {toBnDigits(userRating)})
                  </span>
                )}
                {ratingInfo && (
                  <span className="ml-1 text-xs tabular-nums text-[#54635D] dark:text-[#98ABA4]">
                    গড় {toBnDigits(ratingInfo.avg.toFixed(1))} ({toBnDigits(ratingInfo.count)} জন)
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={hasReported}
                onClick={() => onReport(listing.id)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E6C5C1] px-3.5 py-1.5 text-xs font-semibold text-[#B83B2E] transition-colors hover:bg-[#FCECEB] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap dark:border-[#4D2A26] dark:text-[#FF8A7A] dark:hover:bg-[#311B18]"
              >
                <Flag className="h-3.5 w-3.5" />
                {hasReported
                  ? `রিপোর্ট করা হয়েছে (${toBnDigits(reportCount)})`
                  : 'সন্দেহজনক বিজ্ঞাপন রিপোর্ট করুন'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
