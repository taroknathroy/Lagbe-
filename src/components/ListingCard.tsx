import { useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Flag,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  Share2,
  Star,
  Trash2,
} from 'lucide-react';
import type { Listing, RoleMode } from '../types';
import {
  AD_DURATION_OPTIONS,
  DAY_MS,
  DEFAULT_AD_DURATION_DAYS,
  formatPriceBn,
  getCategoryMeta,
  toBnDigits,
} from '../data/bangladeshGeo';
import { CategoryVisualFallback } from './CategoryVisualFallback';

interface ListingCardProps {
  listing: Listing;
  isMine: boolean;
  isAdmin?: boolean;
  isSaved: boolean;
  role: RoleMode;
  ratingInfo: { avg: number; count: number } | null;
  userRating?: number | null;
  reportCount: number;
  hasReported: boolean;
  onOpenDetail: (listing: Listing) => void;
  onShare: (listing: Listing) => void;
  onToggleSave: (id: string) => void;
  onRate: (id: string, stars: number) => void;
  onReport: (id: string) => void;
  onEdit: (listing: Listing) => void;
  onRenew: (id: string, durationDays: number) => void;
  onDelete: (id: string) => void;
  onToast: (msg: string) => void;
}

export function ListingCard({
  listing,
  isMine,
  isAdmin = false,
  isSaved,
  role,
  ratingInfo,
  userRating = null,
  reportCount,
  hasReported,
  onOpenDetail,
  onShare,
  onToggleSave,
  onRate,
  onReport,
  onEdit,
  onRenew,
  onDelete,
  onToast,
}: ListingCardProps) {
  const [showPhone, setShowPhone] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [renewDays, setRenewDays] = useState<number>(DEFAULT_AD_DURATION_DAYS);

  const catMeta = getCategoryMeta(listing.cat);
  const daysLeft = Math.ceil((listing.expires - Date.now()) / DAY_MS);
  const locationText = [listing.area, listing.district].filter(Boolean).join(', ');

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(listing.phone);
      setCopied(true);
      onToast('ফোন নম্বর কপি করা হয়েছে');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast(toBnDigits(listing.phone));
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#DCE3DE] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-[#25342E] dark:bg-[#16211D]">
      <div
        onClick={() => onOpenDetail(listing)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenDetail(listing);
          }
        }}
        className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[#EDF1EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B134] dark:bg-[#1D2B25]"
        aria-label={`${listing.title} বিস্তারিত দেখুন`}
      >
        {listing.img && !imgError ? (
          <img
            src={listing.img}
            alt={listing.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <CategoryVisualFallback
            cat={listing.cat}
            area={listing.area}
            district={listing.district}
          />
        )}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShare(listing);
            }}
            aria-label="লিংক শেয়ার করুন"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 text-[#17211E] shadow-xs backdrop-blur-xs transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:bg-[#111A16]/85 dark:text-[#EAF1ED] dark:hover:bg-[#111A16]"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(listing.id);
            }}
            aria-label={isSaved ? 'সেভ থেকে সরান' : 'বিজ্ঞাপনটি সেভ করুন'}
            aria-pressed={isSaved}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 text-[#17211E] shadow-xs backdrop-blur-xs transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:bg-[#111A16]/85 dark:text-[#EAF1ED] dark:hover:bg-[#111A16]"
          >
            <Bookmark
              className={`h-4 w-4 ${isSaved ? 'fill-[#0F5C4D] text-[#0F5C4D] dark:fill-[#4FC3A1] dark:text-[#4FC3A1]' : ''}`}
            />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#54635D] dark:text-[#98ABA4]">
          <span className="font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">{catMeta.name}</span>
          <span aria-hidden="true">·</span>
          <span className={listing.kind === 'req' ? 'font-medium text-[#9A6700] dark:text-[#F2B134]' : ''}>
            {listing.kind === 'req' ? 'খুঁজছেন' : 'দিচ্ছেন'}
          </span>
          {listing.verified && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-[#0F5C4D] dark:text-[#5FD1AF]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                ভেরিফাইড
              </span>
            </>
          )}
        </div>

        <div className="mt-2 flex items-start justify-between gap-3">
          <h3
            onClick={() => onOpenDetail(listing)}
            className="cursor-pointer text-[17px] font-semibold leading-snug text-[#17211E] transition-colors hover:text-[#0F5C4D] line-clamp-2 dark:text-[#EAF1ED] dark:hover:text-[#5FD1AF]"
          >
            {listing.title}
          </h3>
          <div className="shrink-0 text-right">
            <span className="tabular-nums text-lg font-bold text-[#0F5C4D] dark:text-[#5FD1AF]">
              ৳{formatPriceBn(listing.price)}
            </span>
            {catMeta.unit && (
              <span className="block text-[11px] text-[#54635D] dark:text-[#98ABA4]">
                {catMeta.unit}
              </span>
            )}
          </div>
        </div>

        <div className="mt-2 flex items-center gap-1.5 text-sm text-[#495852] dark:text-[#A4B5AE]">
          <MapPin className="h-3.5 w-3.5 shrink-0 opacity-75" />
          <span className="truncate">{locationText}</span>
        </div>

        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#4E5C56] dark:text-[#9AAEA6]">
          {listing.desc || 'বিস্তারিত জানতে সরাসরি যোগাযোগ করুন।'}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums text-[#5D6C66] dark:text-[#8FA39B]">
          <span className="inline-flex items-center gap-1">
            <Star
              className={`h-3.5 w-3.5 ${
                ratingInfo
                  ? 'fill-[#F2B134] text-[#F2B134]'
                  : 'text-[#8D9B95] dark:text-[#5E7069]'
              }`}
            />
            {ratingInfo
              ? `${toBnDigits(ratingInfo.avg.toFixed(1))} (${toBnDigits(ratingInfo.count)})`
              : 'রেটিং নেই'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{daysLeft > 0 ? `${toBnDigits(daysLeft)} দিন বাকি` : 'মেয়াদ শেষ'}</span>
          {reportCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#B83B2E] dark:text-[#FF8A7A]">
                {toBnDigits(reportCount)} রিপোর্ট
              </span>
            </>
          )}
        </div>

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-center gap-2 border-t border-[#E8ECE9] pt-3.5 dark:border-[#24322C]">
            {!showPhone ? (
              <button
                type="button"
                onClick={() => setShowPhone(true)}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F5C4D] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B4A3E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B134] whitespace-nowrap shrink-0 dark:bg-[#4FC3A1] dark:text-[#08241B] dark:hover:bg-[#64D0B0]"
              >
                <Phone className="h-4 w-4" />
                {role === 'seek' ? 'ফোন নম্বর দেখুন' : 'যোগাযোগ করুন'}
              </button>
            ) : (
              <div className="flex min-h-[40px] flex-1 items-center justify-between gap-2 rounded-xl border border-[#0F5C4D]/30 bg-[#E5F2ED] px-3 py-1.5 dark:border-[#4FC3A1]/30 dark:bg-[#19332A]">
                <a
                  href={`tel:${listing.phone.replace(/\D/g, '')}`}
                  className="tabular-nums text-sm font-bold text-[#0F5C4D] underline-offset-2 hover:underline whitespace-nowrap dark:text-[#66D3B3]"
                >
                  {toBnDigits(listing.phone)}
                </a>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  aria-label="নম্বর কপি করুন"
                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-white/80 px-2 text-xs font-medium text-[#17211E] transition-colors hover:bg-white dark:bg-[#0F1E18] dark:text-[#EAF1ED]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#0F5C4D] dark:text-[#4FC3A1]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'কপি' : 'কপি'}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => onOpenDetail(listing)}
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#D4DCD6] px-3.5 py-2 text-sm font-medium text-[#17211E] transition-colors hover:bg-[#F1F5F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B134] whitespace-nowrap shrink-0 dark:border-[#2B3D36] dark:text-[#EAF1ED] dark:hover:bg-[#1E2C27]"
            >
              বিস্তারিত
            </button>

            {isMine || isAdmin ? (
              <div className="flex w-full flex-wrap items-center gap-2 pt-1">
                {isMine && (
                  <>
                    <button
                      type="button"
                      onClick={() => onEdit(listing)}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#0F5C4D]/35 bg-[#E5F2ED] px-3 py-1.5 text-xs font-semibold text-[#0F5C4D] transition-colors hover:bg-[#D4EAE1] whitespace-nowrap dark:border-[#4FC3A1]/40 dark:bg-[#19332A] dark:text-[#5FD1AF] dark:hover:bg-[#204237]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      এডিট
                    </button>
                    <div className="flex flex-1 items-center gap-1.5">
                      <select
                        aria-label="নবায়নের মেয়াদ"
                        value={String(renewDays)}
                        onChange={(e) => setRenewDays(Number(e.target.value))}
                        className="min-h-[38px] rounded-xl border border-[#D4DCD6] bg-[#F8FAF8] px-2 py-1 text-xs font-semibold text-[#17211E] focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#121C18] dark:text-[#EAF1ED]"
                      >
                        {AD_DURATION_OPTIONS.map((opt) => (
                          <option key={opt.days} value={String(opt.days)}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onRenew(listing.id, renewDays)}
                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-[#D4DCD6] px-2.5 py-1.5 text-xs font-semibold text-[#0F5C4D] transition-colors hover:bg-[#E5F2ED] whitespace-nowrap dark:border-[#2B3D36] dark:text-[#5FD1AF] dark:hover:bg-[#19332A]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        নবায়ন
                      </button>
                    </div>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onDelete(listing.id)}
                  className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#E6C5C1] px-3 py-1.5 text-xs font-semibold text-[#B83B2E] transition-colors hover:bg-[#FCECEB] whitespace-nowrap dark:border-[#4D2A26] dark:text-[#FF8A7A] dark:hover:bg-[#311B18] ${
                    !isMine ? 'flex-1' : ''
                  }`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {isMine ? 'মুছুন' : 'অ্যাডমিন: মুছুন'}
                </button>
              </div>
            ) : (
              <div className="flex w-full items-center justify-between gap-2 pt-1">
                <select
                  aria-label="রেটিং দিন"
                  value={userRating ? String(userRating) : ''}
                  disabled={userRating !== null}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (val) {
                      onRate(listing.id, val);
                    }
                  }}
                  className="min-h-[36px] rounded-lg border border-[#DCE3DE] bg-[#F8FAF8] px-2.5 py-1 text-xs font-medium text-[#2F3D37] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#293933] dark:bg-[#121C18] dark:text-[#D1DDD7]"
                >
                  <option value="">রেটিং দিন</option>
                  <option value="5">★★★★★ (৫)</option>
                  <option value="4">★★★★ (৪)</option>
                  <option value="3">★★★ (৩)</option>
                  <option value="2">★★ (২)</option>
                  <option value="1">★ (১)</option>
                </select>

                <button
                  type="button"
                  disabled={hasReported}
                  onClick={() => onReport(listing.id)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#7A352E] transition-colors hover:bg-[#FCECEB] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap dark:text-[#F09A8E] dark:hover:bg-[#311B18]"
                >
                  <Flag className="h-3.5 w-3.5" />
                  {hasReported ? 'রিপোর্ট হয়েছে' : 'রিপোর্ট'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
