import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, X } from 'lucide-react';
import type { BannerAd, BannerSlotId } from '../types';

interface AdSpaceModalProps {
  open: boolean;
  initialSlot: BannerSlotId;
  existingAd: BannerAd | null;
  onClose: () => void;
  onSave: (banner: BannerAd) => void;
}

const SLOT_OPTIONS: Array<{ id: BannerSlotId; label: string }> = [
  { id: 'top-banner', label: 'প্রধান ব্যানার স্পেস (উপরে)' },
  { id: 'bottom-left', label: 'ফিচার্ড স্পেস – বাম (নিচে)' },
  { id: 'bottom-right', label: 'ফিচার্ড স্পেস – ডান (নিচে)' },
];

function compressBannerImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1080;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

export function AdSpaceModal({
  open,
  initialSlot,
  existingAd,
  onClose,
  onSave,
}: AdSpaceModalProps) {
  const [slotId, setSlotId] = useState<BannerSlotId>(initialSlot);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [ctaLabel, setCtaLabel] = useState('যোগাযোগ করুন');
  const [contactOrUrl, setContactOrUrl] = useState('');
  const [days, setDays] = useState('15');
  const [imgData, setImgData] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSlotId(initialSlot);
    if (existingAd) {
      setTitle(existingAd.title);
      setSubtitle(existingAd.subtitle);
      setCtaLabel(existingAd.ctaLabel || 'যোগাযোগ করুন');
      setContactOrUrl(existingAd.contactOrUrl);
      setDays(String(existingAd.days || 15));
      setImgData(existingAd.img || '');
    } else {
      setTitle('');
      setSubtitle('');
      setCtaLabel('যোগাযোগ করুন');
      setContactOrUrl('');
      setDays('15');
      setImgData('');
    }
    setError('');
  }, [open, initialSlot, existingAd]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await compressBannerImage(file);
      setImgData(compressed);
    } catch {
      setError('ব্যানার ছবি প্রসেস করা যায়নি।');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanSubtitle = subtitle.trim();
    const cleanContact = contactOrUrl.trim();

    if (!cleanTitle || !cleanSubtitle || !cleanContact) {
      setError('বিজ্ঞাপনের শিরোনাম, বিবরণ এবং ফোন নম্বর বা ওয়েবসাইট লিংক দিন।');
      return;
    }

    onSave({
      slotId,
      title: cleanTitle,
      subtitle: cleanSubtitle,
      ctaLabel: ctaLabel.trim() || 'যোগাযোগ করুন',
      contactOrUrl: cleanContact,
      img: imgData || undefined,
      days: Number(days) || 15,
      created: Date.now(),
      active: true,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="adspace-modal-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DCE3DE] bg-white p-6 shadow-xl dark:border-[#26352F] dark:bg-[#16211D]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E8ECE9] pb-4 dark:border-[#25342E]">
          <div>
            <h2
              id="adspace-modal-title"
              className="text-xl font-bold text-[#17211E] dark:text-[#EAF1ED]"
            >
              বিজ্ঞাপন স্পেসে ব্যানার যুক্ত করুন
            </h2>
            <p className="mt-0.5 text-sm text-[#54635D] dark:text-[#98ABA4]">
              আপনার ব্যবসা বা সেবার প্রচারণা নির্ধারিত স্পেসে প্রদর্শন করুন
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE3DE] text-[#4E5C56] transition-colors hover:bg-[#F1F5F2] dark:border-[#293933] dark:text-[#A4B5AE]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="as-slot" className="mb-1.5 block text-sm font-semibold">
                বিজ্ঞাপন স্পেস
              </label>
              <select
                id="as-slot"
                value={slotId}
                onChange={(e) => setSlotId(e.target.value as BannerSlotId)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              >
                {SLOT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="as-days" className="mb-1.5 block text-sm font-semibold">
                সময়কাল
              </label>
              <select
                id="as-days"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              >
                <option value="7">৭ দিন</option>
                <option value="15">১৫ দিন</option>
                <option value="30">৩০ দিন</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="as-title" className="mb-1.5 block text-sm font-semibold">
              বিজ্ঞাপনের শিরোনাম
            </label>
            <input
              id="as-title"
              type="text"
              placeholder="যেমন: সেফ মুভার্স বিডি — নিরাপদ বাসা বদল সার্ভিস"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
            />
          </div>

          <div>
            <label htmlFor="as-sub" className="mb-1.5 block text-sm font-semibold">
              সংক্ষিপ্ত বিবরণ
            </label>
            <input
              id="as-sub"
              type="text"
              placeholder="যেমন: ঢাকার যেকোনো এলাকায় অভিজ্ঞ কর্মীসহ পিকআপ ও প্যাকিং সুবিধা।"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="as-contact" className="mb-1.5 block text-sm font-semibold">
                ফোন নম্বর বা ওয়েবসাইট লিংক
              </label>
              <input
                id="as-contact"
                type="text"
                placeholder="017XXXXXXXX বা https://..."
                value={contactOrUrl}
                onChange={(e) => setContactOrUrl(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              />
            </div>

            <div>
              <label htmlFor="as-cta" className="mb-1.5 block text-sm font-semibold">
                বাটনের লেখা
              </label>
              <input
                id="as-cta"
                type="text"
                placeholder="যেমন: কল করুন / ভিজিট করুন"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="as-img" className="mb-1.5 block text-sm font-semibold">
              ব্যানার ছবি (ঐচ্ছিক)
            </label>
            <div className="flex items-center gap-3">
              <label
                htmlFor="as-img"
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#B9C6BE] px-4 py-2 text-sm font-medium text-[#34443E] transition-colors hover:bg-[#F3F6F4] dark:border-[#34473F] dark:text-[#C8D6D0] dark:hover:bg-[#1E2C27]"
              >
                <ImagePlus className="h-4 w-4 text-[#0F5C4D] dark:text-[#4FC3A1]" />
                {uploading ? 'ছবি তৈরি হচ্ছে...' : imgData ? 'অন্য ব্যানার বেছে নিন' : 'ব্যানার ছবি আপলোড'}
              </label>
              <input
                id="as-img"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="sr-only"
              />
              {imgData && (
                <button
                  type="button"
                  onClick={() => setImgData('')}
                  className="text-xs font-medium text-[#B83B2E] hover:underline dark:text-[#FF8A7A]"
                >
                  ছবি সরান
                </button>
              )}
            </div>
            {imgData && (
              <img
                src={imgData}
                alt="ব্যানার প্রিভিউ"
                className="mt-3 h-28 w-full rounded-xl object-cover"
              />
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#E6C5C1] bg-[#FCECEB] px-3.5 py-2.5 text-sm font-medium text-[#B83B2E] dark:border-[#4D2A26] dark:bg-[#311B18] dark:text-[#FF8A7A]"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#E8ECE9] pt-4 dark:border-[#25342E]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-[#D4DCD6] px-5 py-2 text-sm font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:text-[#EAF1ED]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="min-h-[44px] rounded-xl bg-[#0F5C4D] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B4A3E] disabled:opacity-50 whitespace-nowrap dark:bg-[#4FC3A1] dark:text-[#08241B]"
            >
              স্পেসে প্রকাশ করুন
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
