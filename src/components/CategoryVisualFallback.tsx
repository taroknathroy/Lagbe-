import { Building2, GraduationCap, Home, Package, Truck } from 'lucide-react';
import type { CategoryId } from '../types';
import { getCategoryMeta } from '../data/bangladeshGeo';

interface CategoryVisualFallbackProps {
  cat: CategoryId;
  area?: string;
  district?: string;
}

export function CategoryVisualFallback({ cat, area, district }: CategoryVisualFallbackProps) {
  const meta = getCategoryMeta(cat);

  const Icon =
    cat === 'rent'
      ? Home
      : cat === 'move'
        ? Truck
        : cat === 'tuition'
          ? GraduationCap
          : cat === 'shop'
            ? Building2
            : Package;

  const palette =
    cat === 'rent'
      ? 'from-[#E6F1EC] to-[#D4E6DF] dark:from-[#162C25] dark:to-[#11221C] text-[#0F5C4D] dark:text-[#5FD1AF]'
      : cat === 'move'
        ? 'from-[#F7EEDB] to-[#EDE0C4] dark:from-[#2B2415] dark:to-[#211B0F] text-[#7A5300] dark:text-[#F2B134]'
        : cat === 'tuition'
          ? 'from-[#E8EFF4] to-[#DAE5EE] dark:from-[#182630] dark:to-[#131E26] text-[#1F4E6E] dark:text-[#7FB6D9]'
          : cat === 'shop'
            ? 'from-[#ECEEE9] to-[#DFE4DC] dark:from-[#1E2622] dark:to-[#171E1B] text-[#2B473D] dark:text-[#8EC0AE]'
            : 'from-[#EFF0EC] to-[#E3E6DF] dark:from-[#1D2421] dark:to-[#161C1A] text-[#3F514A] dark:text-[#9CB0A8]';

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${palette} px-4 text-center select-none`}
    >
      <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-xl bg-white/75 shadow-xs dark:bg-black/25">
        <Icon className="h-6 w-6" strokeWidth={1.75} />
      </div>
      <div className="text-sm font-semibold tracking-normal">{meta.name}</div>
      {(area || district) && (
        <div className="mt-0.5 text-xs opacity-75">
          {[area, district].filter(Boolean).join(', ')}
        </div>
      )}
    </div>
  );
}
