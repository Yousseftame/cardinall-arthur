/**
 * Static product images live in /src/assets/perfumes.
 * Admin builds a gallery from these keys — never uploads to Firebase.
 * Add new assets here when you drop files into assets/perfumes.
 */
import perfume9AmDive from '../assets/perfumes/9_AM_DIVE_transparent.png';
import perfumeBleuDeChanel from '../assets/perfumes/Bleu_de_Chanel_transparent.png';
import perfumePradaBlack from '../assets/perfumes/a_clean_product_cutout_on_a_transparent_background.png';
import perfumeYsl from '../assets/perfumes/ysl_transparent_resend.png';
import perfumeAcquaDiGio from '../assets/perfumes/acqua_di_gio_transparent.png';
import perfumeValentino from '../assets/perfumes/valentino_bottle_transparent.png';

export interface ProductImageOption {
  key: string;
  label: string;
  src: string;
}

export const PRODUCT_IMAGES: ProductImageOption[] = [
  { key: 'bleu-de-chanel', label: 'Bleu de Chanel', src: perfumeBleuDeChanel },
  { key: 'valentino', label: 'Valentino', src: perfumeValentino },
  { key: 'prada-black', label: 'Prada Black', src: perfumePradaBlack },
  { key: '9-am-dive', label: '9 AM Dive', src: perfume9AmDive },
  { key: 'ysl', label: 'YSL MYSLF', src: perfumeYsl },
  { key: 'acqua-di-gio', label: 'Acqua di Gio', src: perfumeAcquaDiGio },
];

/**
 * Legacy keys from earlier catalog records mapped seamlessly to active perfume keys
 * so existing Firestore products display perfume bottles without breaking.
 */
const LEGACY_IMAGE_KEY_MAP: Record<string, string> = {
  bag1: 'bleu-de-chanel',
  bag2: 'valentino',
  bag3: '9-am-dive',
  'emper-luxe-rouge': 'valentino',
  'reflection-mykonos': 'acqua-di-gio',
  'prada-green': 'prada-black',
  'rasasi-hawas-kobra': 'ysl',
};

/** Soft cap for a product gallery (storefront carousels stay usable). */
export const MAX_PRODUCT_GALLERY_IMAGES = 8;

const IMAGE_MAP = Object.fromEntries(
  PRODUCT_IMAGES.map((img) => [img.key, img.src])
) as Record<string, string>;

export const DEFAULT_PRODUCT_IMAGE_KEY = PRODUCT_IMAGES[0]?.key ?? 'bleu-de-chanel';

/** Maps legacy keys (e.g. `bag1`) to their current perfume key. */
export function normalizeProductImageKey(key: string | undefined | null): string {
  const trimmed = String(key || '').trim();
  if (!trimmed) return '';
  return LEGACY_IMAGE_KEY_MAP[trimmed] ?? trimmed;
}

export function resolveProductImage(key: string | undefined | null): string {
  const normalized = normalizeProductImageKey(key);
  if (normalized && IMAGE_MAP[normalized]) return IMAGE_MAP[normalized];
  return IMAGE_MAP[DEFAULT_PRODUCT_IMAGE_KEY] ?? '';
}

export function isValidProductImageKey(key: string): boolean {
  const normalized = normalizeProductImageKey(key);
  return Boolean(normalized && IMAGE_MAP[normalized]);
}

/** Resolve an ordered gallery of static asset keys to image URLs. */
export function resolveProductGallery(keys: string[] | undefined | null): string[] {
  if (!Array.isArray(keys) || keys.length === 0) {
    const fallback = resolveProductImage(DEFAULT_PRODUCT_IMAGE_KEY);
    return fallback ? [fallback] : [];
  }

  const urls = keys
    .map((key) => (isValidProductImageKey(key) ? resolveProductImage(key) : ''))
    .filter(Boolean);

  if (urls.length === 0) {
    const fallback = resolveProductImage(DEFAULT_PRODUCT_IMAGE_KEY);
    return fallback ? [fallback] : [];
  }

  return urls;
}
