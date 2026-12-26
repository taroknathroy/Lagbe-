import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, X } from 'lucide-react';
import type { AdKind, CategoryId, Listing } from '../types';
import type { CreateListingInput } from '../services/firestoreService';
import {
  AD_DURATION_OPTIONS,
  BANGLADESH_GEO,
  CATEGORIES,
  DAY_MS,
  DEFAULT_AD_DURATION_DAYS,
  MAX_AD_DURATION_DAYS,
  MIN_AD_DURATION_DAYS,
  toBnDigits,
} from '../data/bangladeshGeo';
import { compressImageForFirestore } from '../utils/compressImage';

interface PostAdModalProps {
  open: boolean;
  initialKind: AdKind;
  initialCat?: CategoryId;
  editingListing?: Listing | null;
  isSignedIn: boolean;
  authBusy?: boolean;
  authErrorMessage?: string | null;
  submitting?: boolean;
  onRequireSignIn: () => void;
  onClose: () => void;
  onSubmit: (input: CreateListingInput) => Promise<boolean>;
  submitError?: string | null;
}

const DIVISIONS = Object.keys(BANGLADESH_GEO);

export function PostAdModal({
  open,
  initialKind,
  initialCat = 'rent',
  editingListing = null,
  isSignedIn,
  authBusy = false,
  authErrorMessage = null,
  submitting = false,
  submitError = null,
  onRequireSignIn,
  onClose,
  onSubmit,
}: PostAdModalProps) {
  const isEditing = Boolean(editingListing);
  const [kind, setKind] = useState<AdKind>(initialKind);
  const [cat, setCat] = useState<CategoryId>(initialCat);
  const [title, setTitle] = useState('');
  const [division, setDivision] = useState('');
  const [district, setDistrict] = useState('');
  const [area, setArea] = useState('');
  const [price, setPrice] = useState('');
  const [desc, setDesc] = useState('');
  const [phone, setPhone] = useState('');
  const [imgData, setImgData] = useState<string>('');
  const [durationChoice, setDurationChoice] = useState<string>(String(DEFAULT_AD_DURATION_DAYS));
  const [customDays, setCustomDays] = useState<string>('45');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const parsedCustomDays = parseInt(customDays, 10);
  const isKeepDuration = isEditing && durationChoice === 'keep';
  const isCustomDurationValid =
    durationChoice !== 'custom' ||
    (!Number.isNaN(parsedCustomDays) &&
      parsedCustomDays >= MIN_AD_DURATION_DAYS &&
      parsedCustomDays <= MAX_AD_DURATION_DAYS);
  const effectiveDurationDays =
    durationChoice === 'custom'
      ? isCustomDurationValid
        ? parsedCustomDays
        : DEFAULT_AD_DURATION_DAYS
      : parseInt(durationChoice, 10) || DEFAULT_AD_DURATION_DAYS;
  const remainingDays = editingListing
    ? Math.max(0, Math.ceil((editingListing.expires - Date.now()) / DAY_MS))
    : 0;

  useEffect(() => {
    if (!open) return;
    if (editingListing) {
      setKind(editingListing.kind);
      setCat(editingListing.cat);
      setTitle(editingListing.title);
      setDivision(editingListing.division);
      setDistrict(editingListing.district);
      setArea(editingListing.area);
      setPrice(String(editingListing.price));
      setDesc(editingListing.desc);
      setPhone(editingListing.phone);
      setImgData(editingListing.img ?? '');
      setDurationChoice('keep');
      setCustomDays('45');
      setError('');
    } else {
      setKind(initialKind);
      setCat(initialCat);
      setTitle('');
      setDivision('');
      setDistrict('');
      setArea('');
      setPrice('');
      setDesc('');
      setPhone('');
      setImgData('');
      setDurationChoice(String(DEFAULT_AD_DURATION_DAYS));
      setCustomDays('45');
      setError('');
    }
  }, [open, editingListing, initialKind, initialCat]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const districts = division ? BANGLADESH_GEO[division] ?? [] : [];

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const compressed = await compressImageForFirestore(file, 640, 0.68);
      setImgData(compressed);
    } catch {
      setError('ছবিটির আকার বেশি বড় বা প্রসেস করা যায়নি। অপেক্ষাকৃত ছোট ছবি দিন।');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      setError('বিজ্ঞাপন প্রকাশ করতে প্রথমে Google অ্যাকাউন্ট দিয়ে লগইন করুন।');
      return;
    }
    const cleanTitle = title.trim();
    const parsedPrice = parseInt(price, 10);
    const cleanPhone = phone.replace(/\D/g, '');

    if (!cleanTitle || Number.isNaN(parsedPrice) || parsedPrice < 0 || !/^01\d{9}$/.test(cleanPhone) || !division || !district) {
      setError('শিরোনাম, বিভাগ, জেলা, দাম এবং ১১ সংখ্যার ফোন নম্বর (01 দিয়ে শুরু) সঠিকভাবে দিন।');
      return;
    }

    if (!isCustomDurationValid) {
      setError(`মেয়াদ ${toBnDigits(MIN_AD_DURATION_DAYS)} থেকে ${toBnDigits(MAX_AD_DURATION_DAYS)} দিনের মধ্যে লিখুন।`);
      return;
    }

    setError('');
    const ok = await onSubmit({
      kind,
      cat,
      title: cleanTitle,
      division,
      district,
      area: area.trim(),
      price: parsedPrice,
      desc: desc.trim(),
      phone: cleanPhone,
      ...(isKeepDuration ? {} : { durationDays: effectiveDurationDays }),
      ...(imgData ? { img: imgData } : {}),
    });

    if (ok) {
      setTitle('');
      setArea('');
      setPrice('');
      setDesc('');
      setPhone('');
      setImgData('');
      setDurationChoice(String(DEFAULT_AD_DURATION_DAYS));
      setCustomDays('45');
      setError('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-modal-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DCE3DE] bg-white p-6 shadow-xl dark:border-[#26352F] dark:bg-[#16211D]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E8ECE9] pb-4 dark:border-[#25342E]">
          <div>
            <h2 id="post-modal-title" className="text-xl font-bold text-[#17211E] dark:text-[#EAF1ED]">
              {isEditing ? 'বিজ্ঞাপন সম্পাদনা করুন' : 'নতুন বিজ্ঞাপন দিন'}
            </h2>
            <p className="mt-0.5 text-sm text-[#54635D] dark:text-[#98ABA4]">
              {isKeepDuration
                ? remainingDays > 0
                  ? `বর্তমান মেয়াদ অপরিবর্তিত থাকবে (আরও ${toBnDigits(remainingDays)} দিন বাকি)`
                  : 'মেয়াদ বাড়াতে নিচে থেকে নতুন সময়কাল বেছে নিন'
                : `বিজ্ঞাপনটি ${toBnDigits(effectiveDurationDays)} দিনের জন্য প্রকাশিত থাকবে`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE3DE] text-[#4E5C56] transition-colors hover:bg-[#F1F5F2] dark:border-[#293933] dark:text-[#A4B5AE] dark:hover:bg-[#1E2C27]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isSignedIn && (
          <div className="mt-4 space-y-2.5 rounded-xl border border-[#E5C97B] bg-[#FFFDF4] p-3.5 dark:border-[#4D3D14] dark:bg-[#1C1910]">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs font-medium text-[#6B5A32] dark:text-[#D5C392]">
                নিরাপত্তার জন্য বিজ্ঞাপন দিতে Google অ্যাকাউন্টে লগইন প্রয়োজন—যাতে অন্য কেউ আপনার বিজ্ঞাপন মুছতে না পারে।
              </p>
              <button
                type="button"
                disabled={authBusy}
                onClick={onRequireSignIn}
                className="min-h-[38px] shrink-0 rounded-xl bg-[#0F5C4D] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#0B4A3E] disabled:opacity-50 whitespace-nowrap dark:bg-[#4FC3A1] dark:text-[#08241B]"
              >
                {authBusy ? 'লগইন হচ্ছে...' : 'Google দিয়ে লগইন'}
              </button>
            </div>
            {authErrorMessage && (
              <p
                role="alert"
                className="rounded-lg border border-[#E6C5C1] bg-[#FCECEB] px-3 py-2 text-xs font-medium text-[#8D291E] dark:border-[#4D2A26] dark:bg-[#311B18] dark:text-[#FFB3A8]"
              >
                {authErrorMessage}
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#17211E] dark:text-[#EAF1ED]">
              বিজ্ঞাপনের ধরন
            </span>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F0F4F1] p-1 dark:bg-[#111A16]">
              <button
                type="button"
                onClick={() => setKind('offer')}
                className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  kind === 'offer'
                    ? 'bg-[#0F5C4D] text-white shadow-xs dark:bg-[#4FC3A1] dark:text-[#08241B]'
                    : 'text-[#4E5C56] hover:text-[#17211E] dark:text-[#98ABA4] dark:hover:text-[#EAF1ED]'
                }`}
              >
                দিচ্ছি (অফার)
              </button>
              <button
                type="button"
                onClick={() => setKind('req')}
                className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  kind === 'req'
                    ? 'bg-[#F2B134] text-[#3B2800] shadow-xs'
                    : 'text-[#4E5C56] hover:text-[#17211E] dark:text-[#98ABA4] dark:hover:text-[#EAF1ED]'
                }`}
              >
                খুঁজছি (রিকোয়েস্ট)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-cat" className="mb-1.5 block text-sm font-semibold">
                ক্যাটেগরি
              </label>
              <select
                id="post-cat"
                value={cat}
                onChange={(e) => setCat(e.target.value as CategoryId)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="post-price" className="mb-1.5 block text-sm font-semibold">
                দাম বা ভাড়া (টাকা)
              </label>
              <input
                id="post-price"
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="যেমন: ১২০০০"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="post-title" className="mb-1.5 block text-sm font-semibold">
              শিরোনাম
            </label>
            <input
              id="post-title"
              type="text"
              placeholder="যেমন: ২ রুমের ফ্ল্যাট ভাড়া, মিরপুর ১০"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-div" className="mb-1.5 block text-sm font-semibold">
                বিভাগ
              </label>
              <select
                id="post-div"
                value={division}
                onChange={(e) => {
                  const nextDiv = e.target.value;
                  setDivision(nextDiv);
                  const firstDist = BANGLADESH_GEO[nextDiv]?.[0] ?? '';
                  setDistrict(firstDist);
                }}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              >
                <option value="">বিভাগ বেছে নিন</option>
                {DIVISIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="post-dist" className="mb-1.5 block text-sm font-semibold">
                জেলা
              </label>
              <select
                id="post-dist"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                disabled={!division}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              >
                <option value="">জেলা বেছে নিন</option>
                {districts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-area" className="mb-1.5 block text-sm font-semibold">
                এলাকা (থানা/মহল্লা)
              </label>
              <input
                id="post-area"
                type="text"
                placeholder="যেমন: মিরপুর ১০"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              />
            </div>

            <div>
              <label htmlFor="post-phone" className="mb-1.5 block text-sm font-semibold">
                ফোন নম্বর
              </label>
              <input
                id="post-phone"
                type="tel"
                inputMode="tel"
                placeholder="01XXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-duration" className="mb-1.5 block text-sm font-semibold">
                বিজ্ঞাপনের মেয়াদ (সময়কাল)
              </label>
              <select
                id="post-duration"
                value={durationChoice}
                onChange={(e) => setDurationChoice(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              >
                {isEditing && (
                  <option value="keep">
                    {remainingDays > 0
                      ? `বর্তমান মেয়াদ রাখুন (${toBnDigits(remainingDays)} দিন বাকি)`
                      : 'বর্তমান মেয়াদ অপরিবর্তিত রাখুন'}
                  </option>
                )}
                {AD_DURATION_OPTIONS.map((opt) => (
                  <option key={opt.days} value={String(opt.days)}>
                    {opt.label}
                  </option>
                ))}
                <option value="custom">কাস্টম (নিজের মতো দিন)</option>
              </select>
            </div>

            {durationChoice === 'custom' && (
              <div>
                <label htmlFor="post-custom-days" className="mb-1.5 block text-sm font-semibold">
                  কাস্টম দিন ({toBnDigits(MIN_AD_DURATION_DAYS)}–{toBnDigits(MAX_AD_DURATION_DAYS)})
                </label>
                <input
                  id="post-custom-days"
                  type="number"
                  inputMode="numeric"
                  min={MIN_AD_DURATION_DAYS}
                  max={MAX_AD_DURATION_DAYS}
                  placeholder="যেমন: ৪৫"
                  value={customDays}
                  onChange={(e) => setCustomDays(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="post-desc" className="mb-1.5 block text-sm font-semibold">
              বিস্তারিত বিবরণ
            </label>
            <textarea
              id="post-desc"
              rows={3}
              placeholder="কী কী সুবিধা আছে, শর্ত বা কখন যোগাযোগ করবেন..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full rounded-xl border border-[#D4DCD6] bg-white px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
            />
          </div>

          <div>
            <label htmlFor="post-img" className="mb-1.5 block text-sm font-semibold">
              ছবি (ঐচ্ছিক)
            </label>
            <div className="flex items-center gap-3">
              <label
                htmlFor="post-img"
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#B9C6BE] px-4 py-2 text-sm font-medium text-[#34443E] transition-colors hover:bg-[#F3F6F4] dark:border-[#34473F] dark:text-[#C8D6D0] dark:hover:bg-[#1E2C27]"
              >
                <ImagePlus className="h-4 w-4 text-[#0F5C4D] dark:text-[#4FC3A1]" />
                {uploading ? 'ছবি তৈরি হচ্ছে...' : imgData ? 'অন্য ছবি বেছে নিন' : 'ছবি যুক্ত করুন'}
              </label>
              <input
                id="post-img"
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
                alt="আপলোড করা ছবির প্রিভিউ"
                className="mt-3 h-36 w-full rounded-xl object-cover"
              />
            )}
          </div>

          {(error || submitError) && (
            <div
              role="alert"
              className="rounded-xl border border-[#E6C5C1] bg-[#FCECEB] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#B83B2E] break-words dark:border-[#4D2A26] dark:bg-[#311B18] dark:text-[#FF8A7A]"
            >
              {error || submitError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#E8ECE9] pt-4 dark:border-[#25342E]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-[#D4DCD6] px-5 py-2 text-sm font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:text-[#EAF1ED] dark:hover:bg-[#1E2C27]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={uploading || submitting || !isSignedIn}
              className="min-h-[44px] rounded-xl bg-[#0F5C4D] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B4A3E] disabled:opacity-50 whitespace-nowrap dark:bg-[#4FC3A1] dark:text-[#08241B] dark:hover:bg-[#64D0B0]"
            >
              {submitting
                ? isEditing
                  ? 'সংরক্ষণ হচ্ছে...'
                  : 'প্রকাশ হচ্ছে...'
                : isEditing
                  ? 'পরিবর্তন সংরক্ষণ করুন'
                  : `প্রকাশ করুন (${toBnDigits(effectiveDurationDays)} দিন)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
