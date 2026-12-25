import { useState } from 'react';
import { ExternalLink, Megaphone, Phone, Plus } from 'lucide-react';
import type { BannerAd, BannerSlotId } from '../types';
import { toBnDigits } from '../data/bangladeshGeo';

interface AdSpaceBannerProps {
  slotId: BannerSlotId;
  slotLabel: string;
  dimensionsHint: string;
  ad: BannerAd | null;
  variant?: 'wide' | 'card';
  isAdmin?: boolean;
  onBookSlot: (slotId: BannerSlotId) => void;
  onContactAdmin?: () => void;
}

function formatContactHref(raw: string): { href: string; isExternal: boolean } {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return { href: trimmed, isExternal: true };
  }
  const digits = trimmed.replace(/\D/g, '');
  if (/^01\d{9}$/.test(digits)) {
    return { href: `tel:${digits}`, isExternal: false };
  }
  return { href: `https://${trimmed}`, isExternal: true };
}

export function AdSpaceBanner({
  slotId,
  slotLabel,
  dimensionsHint,
  ad,
  variant = 'card',
  isAdmin = false,
  onBookSlot,
  onContactAdmin,
}: AdSpaceBannerProps) {
  const [imgError, setImgError] = useState(false);

  if (!ad || !ad.active) {
    return (
      <div
        className={`flex flex-col justify-between gap-4 rounded-2xl border border-dashed border-[#BFCBC3] bg-[#F1F5F2]/75 p-5 dark:border-[#2C3E37] dark:bg-[#141F1B]/75 ${
          variant === 'wide' ? 'sm:flex-row sm:items-center' : ''
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E5F2ED] text-[#0F5C4D] dark:bg-[#19332A] dark:text-[#5FD1AF]">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#54635D] dark:text-[#98ABA4]">
              <span className="font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">{slotLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{dimensionsHint}</span>
            </div>
            <h3 className="mt-1 text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
              আপনার ব্যবসা বা সেবার বিজ্ঞাপন এখানে দিন
            </h3>
            <p className="mt-0.5 text-sm text-[#4E5C56] dark:text-[#9AAEA6]">
              ব্যানার ছবি, শিরোনাম ও যোগাযোগ নম্বর যুক্ত করে সরাসরি এই স্পেসে বিজ্ঞাপন প্রকাশ করুন।
            </p>
          </div>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={() => onBookSlot(slotId)}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0F5C4D] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B4A3E] whitespace-nowrap dark:bg-[#4FC3A1] dark:text-[#08241B] dark:hover:bg-[#64D0B0]"
          >
            <Plus className="h-4 w-4" />
            এই স্পেসে বিজ্ঞাপন দিন
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onContactAdmin?.()}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#0F5C4D]/40 bg-white px-4 py-2 text-sm font-semibold text-[#0F5C4D] transition-colors hover:bg-[#E5F2ED] whitespace-nowrap dark:border-[#4FC3A1]/40 dark:bg-[#111A16] dark:text-[#5FD1AF]"
          >
            বিজ্ঞাপনের জন্য যোগাযোগ
          </button>
        )}
      </div>
    );
  }

  const { href, isExternal } = formatContactHref(ad.contactOrUrl);

  if (variant === 'wide') {
    return (
      <aside
        aria-label={slotLabel}
        className="overflow-hidden rounded-2xl border border-[#DCE3DE] bg-white dark:border-[#25342E] dark:bg-[#16211D]"
      >
        <div className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            {ad.img && !imgError ? (
              <img
                src={ad.img}
                alt={ad.title}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-16 w-28 shrink-0 rounded-xl object-cover sm:h-20 sm:w-36"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#E5F2ED] text-[#0F5C4D] dark:bg-[#19332A] dark:text-[#5FD1AF]">
                <Megaphone className="h-6 w-6" />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#54635D] dark:text-[#98ABA4]">
                <span className="font-semibold text-[#9A6700] dark:text-[#F2B134]">
                  স্পন্সরড বিজ্ঞাপন
                </span>
                <span aria-hidden="true">·</span>
                <span>{slotLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{toBnDigits(ad.days)} দিনের জন্য</span>
              </div>
              <h3 className="mt-1 truncate text-base font-bold text-[#17211E] sm:text-lg dark:text-[#EAF1ED]">
                {ad.title}
              </h3>
              <p className="mt-0.5 line-clamp-1 text-sm text-[#4E5C56] dark:text-[#9AAEA6]">
                {ad.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={href}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#F2B134] px-4 py-2 text-sm font-bold text-[#3B2800] transition-colors hover:bg-[#E5A424] whitespace-nowrap"
            >
              {isExternal ? <ExternalLink className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
              {ad.ctaLabel || 'যোগাযোগ করুন'}
            </a>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onBookSlot(slotId)}
                className="inline-flex min-h-[40px] items-center rounded-xl border border-[#D4DCD6] px-3 py-2 text-xs font-semibold text-[#4E5C56] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:text-[#A4B5AE] dark:hover:bg-[#1E2C27]"
              >
                পরিবর্তন করুন
              </button>
            )}
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label={slotLabel}
      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DCE3DE] bg-white dark:border-[#25342E] dark:bg-[#16211D]"
    >
      {ad.img && !imgError && (
        <div className="aspect-[16/7] w-full overflow-hidden bg-[#EDF1EE] dark:bg-[#1D2B25]">
          <img
            src={ad.img}
            alt={ad.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#54635D] dark:text-[#98ABA4]">
            <span className="font-semibold text-[#9A6700] dark:text-[#F2B134]">
              স্পন্সরড বিজ্ঞাপন
            </span>
            <span aria-hidden="true">·</span>
            <span>{slotLabel}</span>
          </div>
          <h3 className="mt-1.5 text-base font-bold leading-snug text-[#17211E] dark:text-[#EAF1ED]">
            {ad.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[#4E5C56] dark:text-[#9AAEA6]">
            {ad.subtitle}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8ECE9] pt-3.5 dark:border-[#24322C]">
          <a
            href={href}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#F2B134] px-4 py-1.5 text-xs font-bold text-[#3B2800] transition-colors hover:bg-[#E5A424] whitespace-nowrap"
          >
            {isExternal ? <ExternalLink className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
            {ad.ctaLabel || 'যোগাযোগ করুন'}
          </a>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onBookSlot(slotId)}
              className="inline-flex min-h-[38px] items-center rounded-xl border border-[#D4DCD6] px-3 py-1.5 text-xs font-semibold text-[#4E5C56] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:text-[#A4B5AE]"
            >
              বিজ্ঞাপন আপডেট
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
