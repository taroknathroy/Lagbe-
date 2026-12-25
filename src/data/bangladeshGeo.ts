import type { CategoryId, Listing } from '../types';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  unit: string;
  hint: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'rent', name: 'বাসা ভাড়া', unit: '/মাস', hint: 'ফ্ল্যাট, সাবলেট, মেস' },
  { id: 'move', name: 'মালামাল সরানো', unit: '/ট্রিপ', hint: 'ভ্যান, পিকআপ, ট্রাক' },
  { id: 'tuition', name: 'টিউশন', unit: '/মাস', hint: 'হোম টিউটর ও ব্যাচ' },
  { id: 'shop', name: 'দোকান ও অফিস', unit: '/মাস', hint: 'বাণিজ্যিক স্পেস' },
  { id: 'other', name: 'অন্যান্য', unit: '', hint: 'দরকারি সেবা ও পণ্য' },
];

export const BANGLADESH_GEO: Record<string, string[]> = {
  ঢাকা: [
    'ঢাকা',
    'গাজীপুর',
    'নারায়ণগঞ্জ',
    'নরসিংদী',
    'মানিকগঞ্জ',
    'মুন্সীগঞ্জ',
    'টাঙ্গাইল',
    'কিশোরগঞ্জ',
    'ফরিদপুর',
    'গোপালগঞ্জ',
    'মাদারীপুর',
    'রাজবাড়ী',
    'শরীয়তপুর',
  ],
  চট্টগ্রাম: [
    'চট্টগ্রাম',
    'কক্সবাজার',
    'কুমিল্লা',
    'ফেনী',
    'নোয়াখালী',
    'লক্ষ্মীপুর',
    'চাঁদপুর',
    'ব্রাহ্মণবাড়িয়া',
    'খাগড়াছড়ি',
    'রাঙ্গামাটি',
    'বান্দরবান',
  ],
  রাজশাহী: [
    'রাজশাহী',
    'বগুড়া',
    'নওগাঁ',
    'নাটোর',
    'চাঁপাইনবাবগঞ্জ',
    'জয়পুরহাট',
    'পাবনা',
    'সিরাজগঞ্জ',
  ],
  খুলনা: [
    'খুলনা',
    'বাগেরহাট',
    'সাতক্ষীরা',
    'যশোর',
    'নড়াইল',
    'মাগুরা',
    'ঝিনাইদহ',
    'কুষ্টিয়া',
    'চুয়াডাঙ্গা',
    'মেহেরপুর',
  ],
  বরিশাল: ['বরিশাল', 'ভোলা', 'পটুয়াখালী', 'পিরোজপুর', 'বরগুনা', 'ঝালকাঠি'],
  সিলেট: ['সিলেট', 'মৌলভীবাজার', 'হবিগঞ্জ', 'সুনামগঞ্জ'],
  রংপুর: [
    'রংপুর',
    'দিনাজপুর',
    'গাইবান্ধা',
    'কুড়িগ্রাম',
    'লালমনিরহাট',
    'নীলফামারী',
    'পঞ্চগড়',
    'ঠাকুরগাঁও',
  ],
  ময়মনসিংহ: ['ময়মনসিংহ', 'জামালপুর', 'শেরপুর', 'নেত্রকোণা'],
};

export const DAY_MS = 86_400_000;

export const MIN_AD_DURATION_DAYS = 1;
export const MAX_AD_DURATION_DAYS = 365;
export const DEFAULT_AD_DURATION_DAYS = 30;

export const AD_DURATION_OPTIONS = [
  { days: 7, label: '৭ দিন' },
  { days: 15, label: '১৫ দিন' },
  { days: 30, label: '৩০ দিন' },
  { days: 60, label: '৬০ দিন' },
  { days: 90, label: '৯০ দিন' },
] as const;

export function clampDurationDays(days: number): number {
  if (!Number.isFinite(days)) return DEFAULT_AD_DURATION_DAYS;
  return Math.max(MIN_AD_DURATION_DAYS, Math.min(MAX_AD_DURATION_DAYS, Math.round(days)));
}

export function toBnDigits(value: number | string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(value).replace(/\d/g, (d) => bn[Number(d)]);
}

export function formatPriceBn(amount: number): string {
  const formatted = new Intl.NumberFormat('en-IN').format(amount);
  return toBnDigits(formatted);
}

export function getCategoryMeta(id: CategoryId): CategoryMeta {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[4];
}

export function assetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${relativePath.replace(/^\/+/, '')}`;
}

export function createSeedListings(now = Date.now()): Listing[] {
  return [
    {
      id: 'seed-1',
      kind: 'offer',
      cat: 'rent',
      title: '২ রুমের আলো-বাতাসযুক্ত ফ্ল্যাট ভাড়া, ২য় তলা',
      division: 'ঢাকা',
      district: 'ঢাকা',
      area: 'মিরপুর ১০',
      price: 13500,
      desc: 'লাইনের গ্যাস, নিরবচ্ছিন্ন পানি ও আলাদা প্রিপেইড মিটার আছে। ছোট পরিবার বা চাকরিজীবী দম্পতির জন্য উপযোগী।',
      phone: '01711000001',
      img: assetUrl('src/assets/images/dhaka_flat_interior_1797182696433.jpg'),
      owner: 'demo-owner-1',
      created: now - 2 * 3_600_000,
      expires: now + 26 * DAY_MS,
      verified: true,
    },
    {
      id: 'seed-2',
      kind: 'offer',
      cat: 'move',
      title: 'বাসা বদলের পিকআপ ভ্যান — ২ জন অভিজ্ঞ হেল্পারসহ',
      division: 'ঢাকা',
      district: 'ঢাকা',
      area: 'উত্তরা সেক্টর ৭',
      price: 2500,
      desc: 'ফ্রিজ, আলমারি ও খাট নিরাপদে বাঁধাই করে পরিবহন করা হয়। ঢাকার ভেতরে ও গাজীপুর-নারায়ণগঞ্জে সার্ভিস চালু।',
      phone: '01812000002',
      img: assetUrl('src/assets/images/bangladesh_pickup_van_1797182697929.jpg'),
      owner: 'demo-owner-2',
      created: now - 5 * 3_600_000,
      expires: now + 24 * DAY_MS,
      verified: true,
    },
    {
      id: 'seed-3',
      kind: 'offer',
      cat: 'tuition',
      title: 'অষ্টম থেকে দশম শ্রেণির গণিত ও উচ্চতর গণিত পড়াই',
      division: 'রাজশাহী',
      district: 'রাজশাহী',
      area: 'সাহেব বাজার',
      price: 3000,
      desc: 'রাজশাহী বিশ্ববিদ্যালয়ের গণিত বিভাগের শিক্ষার্থী। সপ্তাহে ৩ দিন বাসায় গিয়ে যত্নসহকারে পড়ানো হয়।',
      phone: '01913000003',
      img: assetUrl('src/assets/images/tuition_study_desk_1797182698834.jpg'),
      owner: 'demo-owner-3',
      created: now - 9 * 3_600_000,
      expires: now + 28 * DAY_MS,
      verified: false,
    },
    {
      id: 'seed-4',
      kind: 'offer',
      cat: 'shop',
      title: 'মেইন রোড সংলগ্ন ৪৫০ বর্গফুটের প্রস্তুত অফিস ও শোরুম',
      division: 'চট্টগ্রাম',
      district: 'চট্টগ্রাম',
      area: 'নাসিরাবাদ',
      price: 22000,
      desc: 'গ্লাস পার্টিশন, এসি লাইন এবং নিজস্ব ওয়াশরুমসহ সম্পূর্ণ প্রস্তুত। আইটি ফার্ম, ট্রাভেল এজেন্সি বা বুটিকের জন্য আদর্শ।',
      phone: '01614000004',
      img: assetUrl('src/assets/images/dhaka_office_space_1797182699124.jpg'),
      owner: 'demo-owner-4',
      created: now - 14 * 3_600_000,
      expires: now + 21 * DAY_MS,
      verified: true,
    },
    {
      id: 'seed-5',
      kind: 'offer',
      cat: 'rent',
      title: 'ছাত্রদের মেসে ১টি সিট খালি আছে (অ্যাটাচড বারান্দা)',
      division: 'সিলেট',
      district: 'সিলেট',
      area: 'জিন্দাবাজার',
      price: 3800,
      desc: 'ওয়াইফাই ও বুয়ার ব্যবস্থা রয়েছে। শান্ত পরিবেশ, পড়াশোনার জন্য উপযোগী। আগামী মাসের ১ তারিখ থেকে ওঠা যাবে।',
      phone: '01715000005',
      owner: 'demo-owner-5',
      created: now - 22 * 3_600_000,
      expires: now + 19 * DAY_MS,
      verified: false,
    },
    {
      id: 'seed-6',
      kind: 'req',
      cat: 'tuition',
      title: 'অষ্টম শ্রেণির শিক্ষার্থীর জন্য ইংরেজি ও বিজ্ঞান টিউটর চাই',
      division: 'ঢাকা',
      district: 'ঢাকা',
      area: 'ধানমন্ডি ১৫',
      price: 4000,
      desc: 'বাংলা মাধ্যমের শিক্ষার্থী। সপ্তাহে ৪ দিন সন্ধ্যা ৬টার পর পড়াতে হবে। ইংরেজি ও বিজ্ঞানে দক্ষ অভিজ্ঞ শিক্ষক অগ্রাধিকার।',
      phone: '01716000006',
      img: assetUrl('src/assets/images/tuition_study_desk_1797182698834.jpg'),
      owner: 'demo-owner-6',
      created: now - 3 * 3_600_000,
      expires: now + 27 * DAY_MS,
      verified: true,
    },
    {
      id: 'seed-7',
      kind: 'req',
      cat: 'move',
      title: 'শুক্রবার সকালে টঙ্গী থেকে মোহাম্মদপুর পিকআপ লাগবে',
      division: 'ঢাকা',
      district: 'গাজীপুর',
      area: 'টঙ্গী স্টেশন রোড',
      price: 3200,
      desc: '১টি ফ্রিজ, ১টি খাট, পড়ার টেবিল ও ৬টি কার্টন নেওয়া হবে। অন্তত ১ জন হেল্পার থাকতে হবে।',
      phone: '01817000007',
      img: assetUrl('src/assets/images/bangladesh_pickup_van_1797182697929.jpg'),
      owner: 'demo-owner-7',
      created: now - 7 * 3_600_000,
      expires: now + 15 * DAY_MS,
      verified: false,
    },
    {
      id: 'seed-8',
      kind: 'req',
      cat: 'rent',
      title: 'ছোট পরিবারের জন্য ২ বেডরুমের নিচতলা বা ২য় তলার বাসা চাই',
      division: 'খুলনা',
      district: 'খুলনা',
      area: 'সোনাডাঙ্গা',
      price: 10000,
      desc: 'ছোট পরিবারের জন্য ২ বেডরুমের নিচতলা বা ২য় তলার বাসা চাই। গ্যাস ও পর্যাপ্ত পানির সুবিধা থাকতে হবে। আগামী মাস থেকে ওঠার পরিকল্পনা। দালাল ছাড়া সরাসরি মালিক যোগাযোগ করুন।',
      phone: '01918000008',
      owner: 'demo-owner-8',
      created: now - 16 * 3_600_000,
      expires: now + 22 * DAY_MS,
      verified: false,
    },
    {
      id: 'seed-9',
      kind: 'offer',
      cat: 'rent',
      title: 'বাসা ভাড়া হবে — ৩ বেডরুমের ফ্যামিলি ফ্ল্যাট (লিফট ও গ্যাসসহ)',
      division: 'ঢাকা',
      district: 'ঢাকা',
      area: 'বনশ্রী ব্লক সি',
      price: 21000,
      desc: 'দক্ষিণমুখী খোলামেলা ৫ম তলার ফ্ল্যাট। ৩টি বেডরুম, ২টি বাথরুম, ২টি বারান্দা, ড্রয়িং-ডাইনিং ও ২৪ ঘণ্টা সিকিউরিটি। শুধুমাত্র পরিবারের জন্য।',
      phone: '01719000009',
      img: assetUrl('src/assets/images/dhaka_flat_interior_1797182696433.jpg'),
      owner: 'demo-owner-9',
      created: now - 1 * 3_600_000,
      expires: now + 29 * DAY_MS,
      verified: true,
    },
    {
      id: 'seed-10',
      kind: 'offer',
      cat: 'rent',
      title: 'বাসা ভাড়া হবে — ১ রুমের সাবলেট (চাকরিজীবী/ছাত্রীর জন্য)',
      division: 'ঢাকা',
      district: 'ঢাকা',
      area: 'মোহাম্মদপুর তাজমহল রোড',
      price: 7500,
      desc: 'আলাদা অ্যাটাচড বাথরুম ও বারান্দাসহ নিরিবিলি পরিবেশ। পানি, গ্যাস ও ওয়াইফাই সুবিধা আছে। মেইন রোড থেকে ২ মিনিটের হাঁটা পথ।',
      phone: '01820000010',
      owner: 'demo-owner-10',
      created: now - 4 * 3_600_000,
      expires: now + 27 * DAY_MS,
      verified: false,
    },
  ];
}
