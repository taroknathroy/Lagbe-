import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Mail,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface InfoPageProps {
  onNavigateView: (view: 'feed' | 'form' | 'about' | 'privacy' | 'contact') => void;
  onToast?: (msg: string) => void;
  onSendContactMessage?: (payload: {
    name: string;
    contact: string;
    subject: string;
    message: string;
  }) => Promise<boolean>;
}

const CONTACT_EMAIL = 'taroknathroy7@gmail.com';

export function AboutUsPage({ onNavigateView }: InfoPageProps) {
  return (
    <article className="space-y-8 rounded-2xl border border-[#DCE3DE] bg-white/95 p-6 sm:p-8 dark:border-[#25342E] dark:bg-[#16211D]/95">
      <div className="border-b border-[#E8ECE9] pb-6 dark:border-[#25342E]">
        <p className="text-xs font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">
          আমাদের সম্পর্কে · About Us
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-[#17211E] sm:text-3xl dark:text-[#EAF1ED]">
          Lagbe 360° — বাংলাদেশের স্থানীয় ভাড়া, ভ্যান ও টিউশন বোর্ড
        </h2>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#495852] dark:text-[#A4B5AE]">
          <strong>Lagbe 360°</strong> একটি সহজ, নির্ভরযোগ্য এবং বাংলাভাষী স্থানীয় বিজ্ঞাপন প্ল্যাটফর্ম। আমাদের মূল লক্ষ্য হলো—কোনো দালাল বা বাড়তি মধ্যস্থতাকারী ছাড়া বাসা বা অফিস ভাড়া, মালামাল সরানোর ভ্যান-পিকআপ এবং যোগ্য হোম টিউটরের তথ্য সরাসরি সাধারণ মানুষের কাছে পৌঁছে দেওয়া।
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-[#E6ECE8] bg-[#F8FAF8] p-5 dark:border-[#24322C] dark:bg-[#111A16]">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E5F2ED] text-[#0F5C4D] dark:bg-[#19332A] dark:text-[#5FD1AF]">
            <Users className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
            দুই পক্ষের জন্য সহজ বোর্ড
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#54635D] dark:text-[#98ABA4]">
            যিনি সেবা বা বাসা খুঁজছেন এবং যিনি ভাড়া বা সেবা দিতে চান—উভয় পক্ষই আলাদাভাবে নিজের প্রয়োজন ও অফার প্রকাশ করতে পারেন।
          </p>
        </div>

        <div className="rounded-xl border border-[#E6ECE8] bg-[#F8FAF8] p-5 dark:border-[#24322C] dark:bg-[#111A16]">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E5F2ED] text-[#0F5C4D] dark:bg-[#19332A] dark:text-[#5FD1AF]">
            <MapPin className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
            সারা বাংলাদেশের ৬৪ জেলা
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#54635D] dark:text-[#98ABA4]">
            ৮টি বিভাগ ও ৬৪টি জেলার থানা বা মহল্লা অনুযায়ী সহজেই আপনার এলাকার নিকটতম বিজ্ঞাপন খুঁজে পাওয়া যায়।
          </p>
        </div>

        <div className="rounded-xl border border-[#E6ECE8] bg-[#F8FAF8] p-5 dark:border-[#24322C] dark:bg-[#111A16]">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E5F2ED] text-[#0F5C4D] dark:bg-[#19332A] dark:text-[#5FD1AF]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
            স্বচ্ছতা ও নিরাপত্তা
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#54635D] dark:text-[#98ABA4]">
            ইউজার রেটিং, সন্দেহজনক বিজ্ঞাপন রিপোর্ট ও মডারেশনের মাধ্যমে আমরা একটি পরিচ্ছন্ন ও বিশ্বাসযোগ্য স্থানীয় বোর্ড বজায় রাখি।
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E8ECE9] pt-5 dark:border-[#25342E]">
        <p className="text-sm text-[#54635D] dark:text-[#98ABA4]">
          আপনার কোনো প্রশ্ন বা মতামত থাকলে আমাদের সাথে সরাসরি যোগাযোগ করুন।
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateView('form')}
            className="min-h-[40px] rounded-xl bg-[#0F5C4D] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B4A3E] dark:bg-[#4FC3A1] dark:text-[#08241B]"
          >
            বিজ্ঞাপন পোস্ট করুন
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('contact')}
            className="min-h-[40px] rounded-xl border border-[#D4DCD6] px-4 py-2 text-sm font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] dark:border-[#2B3D36] dark:text-[#EAF1ED]"
          >
            যোগাযোগ করুন
          </button>
        </div>
      </div>
    </article>
  );
}

export function PrivacyPolicyPage({ onNavigateView }: InfoPageProps) {
  return (
    <article className="space-y-6 rounded-2xl border border-[#DCE3DE] bg-white/95 p-6 sm:p-8 dark:border-[#25342E] dark:bg-[#16211D]/95">
      <div className="border-b border-[#E8ECE9] pb-5 dark:border-[#25342E]">
        <p className="text-xs font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">
          গোপনীয়তা নীতি · Privacy Policy
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-[#17211E] sm:text-3xl dark:text-[#EAF1ED]">
          গোপনীয়তা নীতিমালা (Privacy Policy)
        </h2>
        <p className="mt-1.5 text-xs text-[#54635D] dark:text-[#98ABA4]">
          সর্বশেষ হালনাগাদ: ডিসেম্বর ২০২৬
        </p>
      </div>

      <section className="space-y-2">
        <h3 className="text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
          ১. আমরা কী ধরনের তথ্য সংগ্রহ করি
        </h3>
        <p className="text-sm leading-relaxed text-[#495852] dark:text-[#A4B5AE]">
          <strong>Lagbe 360°</strong>-তে আপনি যখন কোনো বিজ্ঞাপন প্রকাশ করেন বা যোগাযোগ ফর্ম পূরণ করেন, তখন কেবল আপনার নিজ ইচ্ছায় দেওয়া তথ্য (যেমন বিজ্ঞাপনের শিরোনাম, এলাকা, ভাড়া বা মূল্য, বিবরণ, ছবি এবং যোগাযোগের ফোন নম্বর) সংরক্ষণ ও প্রদর্শন করা হয়। এছাড়া সাইটের ভাষা, লাইট/ডার্ক থিম এবং সেভ করা বিজ্ঞাপন মনে রাখার জন্য ব্রাউজারের লোকাল স্টোরেজ বা কুকি ব্যবহার করা হতে পারে।
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
          ২. কুকিজ এবং Google AdSense বিজ্ঞাপন নীতি
        </h3>
        <p className="text-sm leading-relaxed text-[#495852] dark:text-[#A4B5AE]">
          ভবিষ্যতে সাইটের খরচ বহন ও সেবা চালু রাখতে এই ওয়েবসাইটে Google AdSense বা অনুমোদিত থার্ড-পার্টি বিজ্ঞাপন নেটওয়ার্ক ব্যবহৃত হতে পারে। Google সহ থার্ড-পার্টি ভেন্ডররা ব্যবহারকারীর পূর্ববর্তী ভিজিটের তথ্যের ভিত্তিতে প্রাসঙ্গিক বিজ্ঞাপন দেখাতে কুকিজ (যেমন DoubleClick বা বিজ্ঞাপন কুকি) ব্যবহার করতে পারে।
        </p>
        <p className="text-sm leading-relaxed text-[#495852] dark:text-[#A4B5AE]">
          ব্যবহারকারীরা চাইলে যেকোনো সময়{' '}
          <a
            href="https://adssettings.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0F5C4D] underline underline-offset-2 dark:text-[#5FD1AF]"
          >
            Google Ads Settings
          </a>{' '}
          পৃষ্ঠায় গিয়ে পার্সোনালাইজড বিজ্ঞাপন বন্ধ করতে পারেন অথবা ব্রাউজার সেটিংস থেকে কুকি নিয়ন্ত্রণ করতে পারেন।
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
          ৩. তথ্যের ব্যবহার ও সুরক্ষা
        </h3>
        <p className="text-sm leading-relaxed text-[#495852] dark:text-[#A4B5AE]">
          আমরা আপনার ব্যক্তিগত ফোন নম্বর বা ইমেইল কোনো স্প্যাম বা অননুমোদিত বিপণন সংস্থার কাছে বিক্রি বা হস্তান্তর করি না। বিজ্ঞাপনে দেওয়া ফোন নম্বর শুধুমাত্র আগ্রহী ভাড়াটিয়া, শিক্ষার্থী বা সেবাগ্রহীতাদের সরাসরি যোগাযোগের জন্য প্রদর্শিত হয়। ব্যবহারকারী যেকোনো সময় নিজের বিজ্ঞাপন মুছে ফেলতে পারেন এবং ভুয়া বা ক্ষতিকর বিজ্ঞাপন রিপোর্ট করতে পারেন।
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
          ৪. তৃতীয় পক্ষের লিংক ও সম্মতি
        </h3>
        <p className="text-sm leading-relaxed text-[#495852] dark:text-[#A4B5AE]">
          আমাদের ওয়েবসাইট ব্যবহার করার মাধ্যমে আপনি এই গোপনীয়তা নীতিমালার শর্তাবলীতে সম্মতি প্রদান করছেন। স্পন্সরড বিজ্ঞাপন স্পেস বা বহিরাগত লিংকে ক্লিক করলে সংশ্লিষ্ট ওয়েবসাইটের নিজস্ব গোপনীয়তা নীতি প্রযোজ্য হবে।
        </p>
      </section>

      <section className="space-y-2 border-t border-[#E8ECE9] pt-5 dark:border-[#25342E]">
        <h3 className="text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
          ৫. নীতিমালা সংক্রান্ত যোগাযোগ
        </h3>
        <p className="text-sm leading-relaxed text-[#495852] dark:text-[#A4B5AE]">
          এই গোপনীয়তা নীতি সম্পর্কে কোনো প্রশ্ন থাকলে বা আপনার কোনো তথ্য অপসারণ করতে চাইলে{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-semibold text-[#0F5C4D] underline underline-offset-2 dark:text-[#5FD1AF]"
          >
            {CONTACT_EMAIL}
          </a>{' '}
          ঠিকানায় ইমেইল করুন অথবা আমাদের{' '}
          <button
            type="button"
            onClick={() => onNavigateView('contact')}
            className="font-semibold text-[#0F5C4D] underline underline-offset-2 dark:text-[#5FD1AF]"
          >
            যোগাযোগ পেজ
          </button>{' '}
          ব্যবহার করুন।
        </p>
      </section>
    </article>
  );
}

export function ContactPage({ onToast, onSendContactMessage }: InfoPageProps) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [subject, setSubject] = useState('সাধারণ জিজ্ঞাসা');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim() || !message.trim()) {
      setError('আপনার নাম, ইমেইল/ফোন এবং বার্তা সঠিকভাবে লিখুন।');
      return;
    }
    setError('');
    setSubmitted(false);
    setSending(true);
    try {
      const payload = {
        name: name.trim(),
        contact: contact.trim(),
        subject,
        message: message.trim(),
      };
      const ok = onSendContactMessage ? await onSendContactMessage(payload) : true;
      if (ok) {
        setSubmitted(true);
        setName('');
        setContact('');
        setMessage('');
        onToast?.('আপনার বার্তাটি সফলভাবে পাঠানো হয়েছে');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="rounded-2xl border border-[#DCE3DE] bg-white/95 p-6 sm:p-8 lg:col-span-7 dark:border-[#25342E] dark:bg-[#16211D]/95">
        <div className="border-b border-[#E8ECE9] pb-5 dark:border-[#25342E]">
          <p className="text-xs font-semibold text-[#0F5C4D] dark:text-[#5FD1AF]">
            যোগাযোগ · Contact Us
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-[#17211E] dark:text-[#EAF1ED]">
            আমাদের সাথে যোগাযোগ করুন
          </h2>
          <p className="mt-1.5 text-sm text-[#54635D] dark:text-[#98ABA4]">
            বিজ্ঞাপন স্পেস বুকিং, কারিগরি সহায়তা বা অভিযোগ জানাতে নিচের ফর্মটি পূরণ করুন।
          </p>
        </div>

        {submitted && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#0F5C4D]/35 bg-[#E5F2ED] p-4 dark:border-[#4FC3A1]/35 dark:bg-[#173128]">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0F5C4D] dark:text-[#5FD1AF]" />
            <div>
              <p className="text-sm font-bold text-[#0F5C4D] dark:text-[#5FD1AF]">
                ধন্যবাদ! আপনার বার্তাটি সংরক্ষিত হয়েছে।
              </p>
              <p className="mt-0.5 text-xs text-[#3F5850] dark:text-[#A4C7BA]">
                জরুরি প্রয়োজনে সরাসরি{' '}
                <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold underline">
                  {CONTACT_EMAIL}
                </a>{' '}
                ঠিকানায় ইমেইল করতে পারেন।
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="c-name" className="mb-1.5 block text-sm font-semibold">
                আপনার নাম
              </label>
              <input
                id="c-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="যেমন: তারক নাথ রায়"
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              />
            </div>

            <div>
              <label htmlFor="c-contact" className="mb-1.5 block text-sm font-semibold">
                ইমেইল বা ফোন নম্বর
              </label>
              <input
                id="c-contact"
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="01XXXXXXXXX বা email@example.com"
                className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="c-subject" className="mb-1.5 block text-sm font-semibold">
              বিষয়
            </label>
            <select
              id="c-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
            >
              <option value="সাধারণ জিজ্ঞাসা">সাধারণ জিজ্ঞাসা</option>
              <option value="স্পন্সরড ব্যানার বিজ্ঞাপন বুকিং">স্পন্সরড ব্যানার বিজ্ঞাপন বুকিং</option>
              <option value="ভুয়া বিজ্ঞাপন বা রিপোর্ট সংক্রান্ত">ভুয়া বিজ্ঞাপন বা রিপোর্ট সংক্রান্ত</option>
              <option value="মতামত ও পরামর্শ">মতামত ও পরামর্শ</option>
            </select>
          </div>

          <div>
            <label htmlFor="c-msg" className="mb-1.5 block text-sm font-semibold">
              বিস্তারিত বার্তা
            </label>
            <textarea
              id="c-msg"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="আপনার প্রশ্ন বা মতামত এখানে লিখুন..."
              className="w-full rounded-xl border border-[#D4DCD6] bg-[#FAFBF9] px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-[#F2B134] dark:border-[#2B3D36] dark:bg-[#111A16]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#E6C5C1] bg-[#FCECEB] px-3.5 py-2.5 text-sm font-medium text-[#B83B2E] dark:border-[#4D2A26] dark:bg-[#311B18] dark:text-[#FF8A7A]"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C4D] underline-offset-2 hover:underline dark:text-[#5FD1AF]"
            >
              <Mail className="h-3.5 w-3.5" />
              সরাসরি ইমেইল অ্যাপে পাঠান
            </a>

            <button
              type="submit"
              disabled={sending}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F5C4D] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B4A3E] disabled:opacity-50 dark:bg-[#4FC3A1] dark:text-[#08241B]"
            >
              <Send className="h-4 w-4" />
              {sending ? 'পাঠানো হচ্ছে...' : 'বার্তা পাঠান'}
            </button>
          </div>
        </form>
      </div>

      <aside className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl border border-[#DCE3DE] bg-white/95 p-6 dark:border-[#25342E] dark:bg-[#16211D]/95">
          <h3 className="text-base font-bold text-[#17211E] dark:text-[#EAF1ED]">
            সরাসরি যোগাযোগের ঠিকানা
          </h3>
          <div className="mt-4 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F2ED] text-[#0F5C4D] dark:bg-[#19332A] dark:text-[#5FD1AF]">
                <Mail className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs text-[#54635D] dark:text-[#98ABA4]">অফিশিয়াল ইমেইল</div>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-semibold text-[#0F5C4D] hover:underline dark:text-[#5FD1AF]"
                >
                  {CONTACT_EMAIL}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F2ED] text-[#0F5C4D] dark:bg-[#19332A] dark:text-[#5FD1AF]">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs text-[#54635D] dark:text-[#98ABA4]">সেবা এলাকা</div>
                <div className="font-semibold text-[#17211E] dark:text-[#EAF1ED]">
                  ঢাকা ও সমগ্র বাংলাদেশ (৮ বিভাগ, ৬৪ জেলা)
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F2ED] text-[#0F5C4D] dark:bg-[#19332A] dark:text-[#5FD1AF]">
                <MessageSquare className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs text-[#54635D] dark:text-[#98ABA4]">সাপোর্ট সময়</div>
                <div className="font-semibold text-[#17211E] dark:text-[#EAF1ED]">
                  প্রতিদিন সকাল ৯টা – রাত ৯টা
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
