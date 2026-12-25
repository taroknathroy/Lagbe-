import {
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Mail,
  Megaphone,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { BannerAd, BannerSlotId, ContactMessageRecord, Listing } from '../types';
import { formatPriceBn, getCategoryMeta, toBnDigits } from '../data/bangladeshGeo';

interface AdminPanelProps {
  listings: Listing[];
  bannerAds: Record<BannerSlotId, BannerAd | null>;
  contactMessages: ContactMessageRecord[];
  seeding?: boolean;
  getReportCount: (id: string) => number;
  onToggleVerify: (id: string) => void;
  onToggleHide: (id: string, nextStatus: 'active' | 'hidden') => void;
  onClearReports: (id: string) => void;
  onDelete: (id: string) => void;
  onDeleteMessage: (id: string) => void;
  onSeedDemo: () => void;
  onEditBanner: (slotId: BannerSlotId) => void;
  onToggleBannerActive: (slotId: BannerSlotId) => void;
  onRemoveBanner: (slotId: BannerSlotId) => void;
}

const BANNER_SLOT_META: Array<{ id: BannerSlotId; label: string }> = [
  { id: 'top-banner', label: 'প্রধান ব্যানার স্পেস (উপরে)' },
  { id: 'bottom-left', label: 'ফিচার্ড স্পেস – বাম (নিচে)' },
  { id: 'bottom-right', label: 'ফিচার্ড স্পেস – ডান (নিচে)' },
];

export function AdminPanel({
  listings,
  bannerAds,
  contactMessages,
  seeding = false,
  getReportCount,
  onToggleVerify,
  onToggleHide,
  onClearReports,
  onDelete,
  onDeleteMessage,
  onSeedDemo,
  onEditBanner,
  onToggleBannerActive,
  onRemoveBanner,
}: AdminPanelProps) {
  const sorted = [...listings].sort((a, b) => getReportCount(b.id) - getReportCount(a.id));

  return (
    <div className="space-y-6">
      {/* Banner Ad Space Management */}
      <section
        aria-label="ব্যানার বিজ্ঞাপন স্পেস পরিচালনা"
        className="rounded-2xl border border-[#DCE3DE] bg-white p-5 dark:border-[#25342E] dark:bg-[#16211D]"
      >
        <div className="flex flex-col justify-between gap-2 border-b border-[#E8ECE9] pb-4 dark:border-[#25342E] sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <Megaphone className="h-5 w-5 text-[#0F5C4D] dark:text-[#5FD1AF]" />
            <div>
              <h2 className="text-lg font-bold text-[#17211E] dark:text-[#EAF1ED]">
                বিজ্ঞাপন স্পেস পরিচালনা
              </h2>
              <p className="text-xs text-[#54635D] dark:text-[#98ABA4]">
                ওয়েবসাইটের ৩টি নির্ধারিত ব্যানার বিজ্ঞাপন স্পেস এখান থেকে নিয়ন্ত্রণ করুন।
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-[#E8ECE9] dark:divide-[#25342E]">
          {BANNER_SLOT_META.map((slot) => {
            const ad = bannerAds[slot.id];
            return (
              <div
                key={slot.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">
                    {slot.label}
                  </div>
                  {ad ? (
                    <div className="mt-0.5 truncate text-sm font-semibold text-[#17211E] dark:text-[#EAF1ED]">
                      {ad.title}{' '}
                      <span className="text-xs font-normal text-[#54635D] dark:text-[#98ABA4]">
                        ({ad.active ? 'চালু' : 'বন্ধ'})
                      </span>
                    </div>
                  ) : (
                    <div className="mt-0.5 text-sm text-[#54635D] dark:text-[#98ABA4]">
                      খালি স্পেস (নতুন বিজ্ঞাপনের জন্য উন্মুক্ত)
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditBanner(slot.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3 py-1.5 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {ad ? 'সম্পাদনা' : 'বিজ্ঞাপন দিন'}
                  </button>

                  {ad && (
                    <>
                      <button
                        type="button"
                        onClick={() => onToggleBannerActive(slot.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3 py-1.5 text-xs font-semibold text-[#4E5C56] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#A4B5AE]"
                      >
                        {ad.active ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            লুকান
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            চালু করুন
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveBanner(slot.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E6C5C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#B83B2E] transition-colors hover:bg-[#FCECEB] whitespace-nowrap dark:border-[#4D2A26] dark:bg-[#111A16] dark:text-[#FF8A7A]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        খালি করুন
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Listings Moderation */}
      <section
        aria-label="অ্যাডমিন মডারেশন প্যানেল"
        className="rounded-2xl border border-[#E5C97B] bg-[#FFFDF7] p-5 dark:border-[#4D3D14] dark:bg-[#1C1910]"
      >
        <div className="flex flex-col justify-between gap-2 border-b border-[#EFE3BD] pb-4 dark:border-[#3A2F12] sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#9A6700] dark:text-[#F2B134]" />
            <div>
              <h2 className="text-lg font-bold text-[#17211E] dark:text-[#EAF1ED]">
                বিজ্ঞাপন মডারেশন
              </h2>
              <p className="text-xs text-[#6B5A32] dark:text-[#C4B489]">
                বেশি রিপোর্ট পাওয়া বিজ্ঞাপনগুলো আগে দেখানো হচ্ছে। ৩ বা তার বেশি রিপোর্ট হলে বিজ্ঞাপন সাধারণ বোর্ড থেকে লুকিয়ে যায়।
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold tabular-nums text-[#6B5A32] dark:text-[#C4B489]">
            মোট বিজ্ঞাপন: {toBnDigits(sorted.length)}টি
          </span>
        </div>

        {sorted.length === 0 ? (
          <div className="space-y-4 py-8 text-center text-sm text-[#54635D] dark:text-[#98ABA4]">
            <p>মডারেশনের জন্য এখনো কোনো বিজ্ঞাপন নেই।</p>
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedDemo}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0F5C4D] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0B4A3E] disabled:opacity-50 dark:bg-[#4FC3A1] dark:text-[#08241B]"
            >
              <Database className="h-4 w-4" />
              {seeding ? 'নমুনা বিজ্ঞাপন যোগ হচ্ছে...' : 'নমুনা বিজ্ঞাপন যোগ করুন (১০টি)'}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#EFE8D0] dark:divide-[#2F2815]">
            {sorted.map((item) => {
              const reports = getReportCount(item.id);
              const cat = getCategoryMeta(item.cat);
              const isHidden = item.status === 'hidden';
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#54635D] dark:text-[#98ABA4]">
                      <span className="font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">{cat.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.district}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">৳{formatPriceBn(item.price)}</span>
                      {item.verified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">ভেরিফাইড</span>
                        </>
                      )}
                      {isHidden && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#B83B2E] dark:text-[#FF8A7A]">লুকানো</span>
                        </>
                      )}
                      {reports > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#B83B2E] dark:text-[#FF8A7A]">
                            {toBnDigits(reports)} রিপোর্ট
                          </span>
                        </>
                      )}
                    </div>
                    <div className="mt-1 truncate text-sm font-semibold text-[#17211E] dark:text-[#EAF1ED]">
                      {item.title}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleVerify(item.id)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3 py-1.5 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#16211D] dark:text-[#EAF1ED]"
                    >
                      {item.verified ? (
                        <>
                          <XCircle className="h-3.5 w-3.5 text-[#9A6700]" />
                          ভেরিফাই বাতিল
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#0F5C4D] dark:text-[#4FC3A1]" />
                          ভেরিফাই করুন
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleHide(item.id, isHidden ? 'active' : 'hidden')}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3 py-1.5 text-xs font-semibold text-[#4E5C56] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#16211D] dark:text-[#A4B5AE]"
                    >
                      {isHidden ? (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          দেখান
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          লুকান
                        </>
                      )}
                    </button>

                    {reports > 0 && (
                      <button
                        type="button"
                        onClick={() => onClearReports(item.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3 py-1.5 text-xs font-semibold text-[#4E5C56] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#16211D] dark:text-[#A4B5AE]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        রিপোর্ট মুছুন
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E6C5C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#B83B2E] transition-colors hover:bg-[#FCECEB] whitespace-nowrap dark:border-[#4D2A26] dark:bg-[#16211D] dark:text-[#FF8A7A]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      মুছুন
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Contact Messages Inbox (Admin-Only PII Isolated) */}
      <section
        aria-label="যোগাযোগের বার্তা ইনবক্স"
        className="rounded-2xl border border-[#DCE3DE] bg-white p-5 dark:border-[#25342E] dark:bg-[#16211D]"
      >
        <div className="flex flex-col justify-between gap-2 border-b border-[#E8ECE9] pb-4 dark:border-[#25342E] sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <Mail className="h-5 w-5 text-[#0F5C4D] dark:text-[#5FD1AF]" />
            <div>
              <h2 className="text-lg font-bold text-[#17211E] dark:text-[#EAF1ED]">
                যোগাযোগের বার্তা ({toBnDigits(contactMessages.length)})
              </h2>
              <p className="text-xs text-[#54635D] dark:text-[#98ABA4]">
                শুধুমাত্র অ্যাডমিন এই ইনবক্স দেখতে ও পরিচালনা করতে পারবেন।
              </p>
            </div>
          </div>
        </div>

        {contactMessages.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#54635D] dark:text-[#98ABA4]">
            এখনো কোনো নতুন বার্তা আসেনি।
          </div>
        ) : (
          <div className="divide-y divide-[#E8ECE9] dark:divide-[#25342E]">
            {contactMessages.map((msg) => (
              <div
                key={msg.id}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#54635D] dark:text-[#98ABA4]">
                    <span className="font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">{msg.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#17211E] dark:text-[#EAF1ED]">{msg.contact}</span>
                  </div>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#43514B] dark:text-[#B4C3BC]">
                    {msg.message}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteMessage(msg.id)}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-[#E6C5C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#B83B2E] transition-colors hover:bg-[#FCECEB] whitespace-nowrap dark:border-[#4D2A26] dark:bg-[#111A16] dark:text-[#FF8A7A]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  মুছুন
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
