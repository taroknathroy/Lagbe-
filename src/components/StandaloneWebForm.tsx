import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ImagePlus,
  MapPin,
  Phone,
  RotateCcw,
  Send,
  Share2,
} from 'lucide-react';
import type { AdKind, CategoryId, Listing } from '../types';
import type { CreateListingInput } from '../services/firestoreService';
import {
  AD_DURATION_OPTIONS,
  BANGLADESH_GEO,
  CATEGORIES,
  DEFAULT_AD_DURATION_DAYS,
  MAX_AD_DURATION_DAYS,
  MIN_AD_DURATION_DAYS,
  formatPriceBn,
  getCategoryMeta,
  toBnDigits,
} from '../data/bangladeshGeo';
import { CategoryVisualFallback } from '../components/CategoryVisualFallback';
import { downloadStandaloneWebFormHtml } from '../utils/exportStandaloneForm';
import { compressImageForFirestore } from '../utils/compressImage';

interface StandaloneWebFormProps {
  initialKind: AdKind;
  isSignedIn: boolean;
  authBusy?: boolean;
  authErrorMessage?: string | null;
  onRequireSignIn: () => void;
  onSubmitListing: (input: CreateListingInput) => Promise<Listing | null>;
  onViewFeed: () => void;
  onShareForm: () => void;
  onToast: (msg: string) => void;
}

const DIVISIONS = Object.keys(BANGLADESH_GEO);

export function StandaloneWebForm({
  initialKind,
  isSignedIn,
  authBusy = false,
  authErrorMessage = null,
  onRequireSignIn,
  onSubmitListing,
  onViewFeed,
  onShareForm,
  onToast,
}: StandaloneWebFormProps) {
  const [kind, setKind] = useState<AdKind>(initialKind);
  const [cat, setCat] = useState<CategoryId>('rent');
  const [title, setTitle] = useState('');
  const [division, setDivision] = useState('');
  const [district, setDistrict] = useState('');
  const [area, setArea] = useState('');
  const [price, setPrice] = useState('');
  const [desc, setDesc] = useState('');
  const [phone, setPhone] = useState('');
  const [imgData, setImgData] = useState('');
  const [durationChoice, setDurationChoice] = useState<string>(String(DEFAULT_AD_DURATION_DAYS));
  const [customDays, setCustomDays] = useState<string>('45');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<Listing | null>(null);

  const districts = division ? BANGLADESH_GEO[division] ?? [] : [];
  const catMeta = getCategoryMeta(cat);

  const parsedCustomDays = parseInt(customDays, 10);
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

  const [submitting, setSubmitting] = useState(false);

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

  const resetForm = () => {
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
  };

  const handleCopyLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('view', 'form');
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      onToast('ওয়েব ফর্মের লিংক কপি হয়েছে');
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      onToast('লিংক কপি করা যায়নি');
    }
  };

  const handleDownloadCopy = () => {
    downloadStandaloneWebFormHtml();
    onToast('অতিরিক্ত এক কপি HTML ওয়েব ফর্ম ডাউনলোড হয়েছে');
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

    if (
      !cleanTitle ||
      Number.isNaN(parsedPrice) ||
      parsedPrice < 0 ||
      !/^01\d{9}$/.test(cleanPhone) ||
      !division ||
      !district
    ) {
      setError('শিরোনাম, বিভাগ, জেলা, দাম এবং ১১ সংখ্যার ফোন নম্বর (01 দিয়ে শুরু) সঠিকভাবে দিন।');
      return;
    }

    if (!isCustomDurationValid) {
      setError(`মেয়াদ ${toBnDigits(MIN_AD_DURATION_DAYS)} থেকে ${toBnDigits(MAX_AD_DURATION_DAYS)} দিনের মধ্যে লিখুন।`);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const created = await onSubmitListing({
        kind,
        cat,
        title: cleanTitle,
        division,
        district,
        area: area.trim(),
        price: parsedPrice,
        desc: desc.trim(),
        phone: cleanPhone,
        durationDays: effectiveDurationDays,
        ...(imgData ? { img: imgData } : {}),
      });
      if (created) {
        setLastSubmitted(created);
        resetForm();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const numericPrice = parseInt(price, 10);
  const previewPriceText = !Number.isNaN(numericPrice) && numericPrice >= 0 ? formatPriceBn(numericPrice) : '০';
  const previewLocation = [area.trim(), district, division].filter(Boolean).join(', ') || 'এলাকা, জেলা';

  return (
    <section aria-label="বিজ্ঞাপন জমা দেওয়ার ওয়েব ফর্ম" className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* Left: Full-Page Web Form */}
      <div className="rounded-2xl border border-[#DCE3DE] bg-white p-6 shadow-2xs sm:p-8 lg:col-span-7 dark:border-[#25342E] dark:bg-[#16211D]">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E8ECE9] pb-5 dark:border-[#25342E] sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#17211E] dark:text-[#EAF1ED]">
              বিজ্ঞাপন জমা দেওয়ার ওয়েব ফর্ম
            </h2>
            <p className="mt-1 text-sm text-[#54635D] dark:text-[#98ABA4]">
              সরাসরি বোর্ডে প্রকাশ করুন অথবা অফলাইন ব্যবহারের জন্য অতিরিক্ত HTML কপি ডাউনলোড করুন।
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadCopy}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#0F5C4D] bg-[#E5F2ED] px-4 py-2 text-xs font-bold text-[#0F5C4D] transition-colors hover:bg-[#D4EAE1] whitespace-nowrap dark:border-[#4FC3A1]/50 dark:bg-[#19332A] dark:text-[#5FD1AF] dark:hover:bg-[#204237]"
          >
            <Download className="h-4 w-4" />
            HTML ফর্ম কপি ডাউনলোড
          </button>

          <button
            type="button"
            onClick={onShareForm}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#D4DCD6] bg-white px-4 py-2 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED]"
          >
            <Share2 className="h-4 w-4 text-[#0F5C4D] dark:text-[#4FC3A1]" />
            ফর্ম শেয়ার (GitHub লিংক)
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#D4DCD6] bg-white px-4 py-2 text-xs font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:bg-[#111A16] dark:text-[#EAF1ED]"
          >
            {copiedLink ? <Check className="h-4 w-4 text-[#0F5C4D] dark:text-[#4FC3A1]" /> : <Copy className="h-4 w-4" />}
            {copiedLink ? 'ফর্ম লিংক কপি হয়েছে' : 'ফর্ম লিংক কপি'}
          </button>
        </div>

        {lastSubmitted && (
          <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-[#0F5C4D]/35 bg-[#E5F2ED] p-4 sm:flex-row sm:items-center dark:border-[#4FC3A1]/35 dark:bg-[#173128]">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0F5C4D] dark:text-[#5FD1AF]" />
              <div>
                <p className="text-sm font-bold text-[#0F5C4D] dark:text-[#5FD1AF]">
                  “{lastSubmitted.title}” সফলভাবে প্রকাশিত হয়েছে
                </p>
                <p className="text-xs text-[#3F5850] dark:text-[#A4C7BA]">
                  আপনি চাইলে এখনই বোর্ডে দেখতে পারেন অথবা নতুন আরেকটি বিজ্ঞাপন জমা দিতে পারেন।
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onViewFeed}
              className="min-h-[38px] shrink-0 rounded-xl bg-[#0F5C4D] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B4A3E] whitespace-nowrap dark:bg-[#4FC3A1] dark:text-[#08241B]"
            >
              বোর্ডে দেখুন
            </button>
          </div>
        )}

        {!isSignedIn && (
          <div className="mt-5 space-y-2.5 rounded-xl border border-[#E5C97B] bg-[#FFFDF4] p-4 dark:border-[#4D3D14] dark:bg-[#1C1910]">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs font-medium text-[#6B5A32] dark:text-[#D5C392]">
                নিরাপত্তার জন্য সরাসরি বোর্ডে বিজ্ঞাপন প্রকাশ করতে Google অ্যাকাউন্ট দিয়ে লগইন করুন।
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

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#17211E] dark:text-[#EAF1ED]">
              বিজ্ঞাপনের ধরন
            </span>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F0F4F1] p-1 dark:bg-[#111A16]">
              <button
                type="button"
                onClick={() => setKind('offer')}
                className={`min-h-[42px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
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
                className={`min-h-[42px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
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
              <label htmlFor="wf-cat" className="mb-1.5 block text-sm font-semibold">
                ক্যাটেগরি
              </label>
              <select
                id="wf-cat"
                value={cat}
                onChange={(e) => setCat(e.target.value as CategoryId)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="wf-price" className="mb-1.5 block text-sm font-semibold">
                দাম বা ভাড়া (টাকা)
              </label>
              <input
                id="wf-price"
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="যেমন: ১২০০০"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="wf-title" className="mb-1.5 block text-sm font-semibold">
              বিজ্ঞাপনের শিরোনাম
            </label>
            <input
              id="wf-title"
              type="text"
              placeholder="যেমন: ২ রুমের ফ্ল্যাট ভাড়া, মিরপুর ১০"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="wf-div" className="mb-1.5 block text-sm font-semibold">
                বিভাগ
              </label>
              <select
                id="wf-div"
                value={division}
                onChange={(e) => {
                  const nextDiv = e.target.value;
                  setDivision(nextDiv);
                  setDistrict(BANGLADESH_GEO[nextDiv]?.[0] ?? '');
                }}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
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
              <label htmlFor="wf-dist" className="mb-1.5 block text-sm font-semibold">
                জেলা
              </label>
              <select
                id="wf-dist"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                disabled={!division}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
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
              <label htmlFor="wf-area" className="mb-1.5 block text-sm font-semibold">
                এলাকা (থানা/মহল্লা)
              </label>
              <input
                id="wf-area"
                type="text"
                placeholder="যেমন: মিরপুর ১০"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              />
            </div>

            <div>
              <label htmlFor="wf-phone" className="mb-1.5 block text-sm font-semibold">
                ফোন নম্বর
              </label>
              <input
                id="wf-phone"
                type="tel"
                inputMode="tel"
                placeholder="01XXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="wf-duration" className="mb-1.5 block text-sm font-semibold">
                বিজ্ঞাপনের মেয়াদ (সময়কাল)
              </label>
              <select
                id="wf-duration"
                value={durationChoice}
                onChange={(e) => setDurationChoice(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              >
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
                <label htmlFor="wf-custom-days" className="mb-1.5 block text-sm font-semibold">
                  কাস্টম দিন ({toBnDigits(MIN_AD_DURATION_DAYS)}–{toBnDigits(MAX_AD_DURATION_DAYS)})
                </label>
                <input
                  id="wf-custom-days"
                  type="number"
                  inputMode="numeric"
                  min={MIN_AD_DURATION_DAYS}
                  max={MAX_AD_DURATION_DAYS}
                  placeholder="যেমন: ৪৫"
                  value={customDays}
                  onChange={(e) => setCustomDays(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="wf-desc" className="mb-1.5 block text-sm font-semibold">
              বিস্তারিত বিবরণ
            </label>
            <textarea
              id="wf-desc"
              rows={4}
              placeholder="কী কী সুবিধা আছে, শর্ত বা কখন যোগাযোগ করবেন..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
            />
          </div>

          <div>
            <label htmlFor="wf-img" className="mb-1.5 block text-sm font-semibold">
              ছবি (ঐচ্ছিক)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="wf-img"
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#B9C6BE] px-4 py-2 text-sm font-medium text-[#34443E] transition-colors hover:bg-[#F3F6F4] dark:border-[#34473F] dark:text-[#C8D6D0] dark:hover:bg-[#1E2C27]"
              >
                <ImagePlus className="h-4 w-4 text-[#0F5C4D] dark:text-[#4FC3A1]" />
                {uploading ? 'ছবি তৈরি হচ্ছে...' : imgData ? 'অন্য ছবি বেছে নিন' : 'ছবি যুক্ত করুন'}
              </label>
              <input
                id="wf-img"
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
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#E6C5C1] bg-[#FCECEB] px-3.5 py-2.5 text-sm font-medium text-[#B83B2E] dark:border-[#4D2A26] dark:bg-[#311B18] dark:text-[#FF8A7A]"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E8ECE9] pt-5 dark:border-[#25342E]">
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D4DCD6] px-4 py-2 text-sm font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap dark:border-[#2B3D36] dark:text-[#EAF1ED] dark:hover:bg-[#1E2C27]"
            >
              <RotateCcw className="h-4 w-4" />
              পরিষ্কার করুন
            </button>
            <button
              type="submit"
              disabled={uploading || submitting || !isSignedIn}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F5C4D] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B4A3E] disabled:opacity-50 whitespace-nowrap dark:bg-[#4FC3A1] dark:text-[#08241B] dark:hover:bg-[#64D0B0]"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'প্রকাশ হচ্ছে...' : `প্রকাশ করুন (${toBnDigits(effectiveDurationDays)} দিন)`}
            </button>
          </div>
        </form>
      </div>

      {/* Right: Live Ad Card Preview */}
      <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-5">
        <div>
          <h3 className="text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
            লাইভ কার্ড প্রিভিউ
          </h3>
          <p className="text-xs text-[#54635D] dark:text-[#98ABA4]">
            ফর্ম পূরণ করার সাথে সাথে বোর্ডে বিজ্ঞাপনটি যেমন দেখাবে
          </p>
        </div>

        <article className="overflow-hidden rounded-2xl border border-[#DCE3DE] bg-white shadow-2xs dark:border-[#25342E] dark:bg-[#16211D]">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EDF1EE] dark:bg-[#1D2B25]">
            {imgData ? (
              <img
                src={imgData}
                alt={title || 'প্রিভিউ'}
                className="h-full w-full object-cover"
              />
            ) : (
              <CategoryVisualFallback
                cat={cat}
                area={area.trim()}
                district={district}
              />
            )}
          </div>

          <div className="p-5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#54635D] dark:text-[#98ABA4]">
              <span className="font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">{catMeta.name}</span>
              <span aria-hidden="true">·</span>
              <span className={kind === 'req' ? 'font-medium text-[#9A6700] dark:text-[#F2B134]' : ''}>
                {kind === 'req' ? 'খুঁজছেন' : 'দিচ্ছেন'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{toBnDigits(effectiveDurationDays)} দিন বাকি</span>
            </div>

            <div className="mt-2 flex items-start justify-between gap-3">
              <h4 className="text-[17px] font-semibold leading-snug text-[#17211E] dark:text-[#EAF1ED]">
                {title.trim() || 'আপনার বিজ্ঞাপনের শিরোনাম এখানে দেখাবে'}
              </h4>
              <div className="shrink-0 text-right">
                <span className="tabular-nums text-lg font-bold text-[#0F5C4D] dark:text-[#5FD1AF]">
                  ৳{previewPriceText}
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
              <span className="truncate">{previewLocation}</span>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-[#4E5C56] dark:text-[#9AAEA6]">
              {desc.trim() || 'আপনার লেখা বিস্তারিত বিবরণ এখানে সুন্দরভাবে প্রদর্শিত হবে।'}
            </p>

            <div className="mt-4 flex items-center justify-between border-t border-[#E8ECE9] pt-3.5 dark:border-[#24322C]">
              <span className="inline-flex items-center gap-2 rounded-xl bg-[#0F5C4D] px-4 py-2 text-xs font-semibold text-white dark:bg-[#4FC3A1] dark:text-[#08241B]">
                <Phone className="h-3.5 w-3.5" />
                {phone.trim() ? toBnDigits(phone.trim()) : 'ফোন নম্বর দেখুন'}
              </span>
              <span className="text-xs text-[#54635D] dark:text-[#98ABA4]">প্রিভিউ মোড</span>
            </div>
          </div>
        </article>
      </aside>
    </section>
  );
}
