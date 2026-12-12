import {
  HOME_CATEGORIES,
  type HomeCategoryItem,
} from "@/config/categories/home-categories";

export const LIVE_CATEGORY_CODES = new Set<string>(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17"]);

export interface RegisteredCategory extends HomeCategoryItem {
  isLive: boolean;
  href: string;
  moduleId: string;
}

export const CATEGORY_REGISTRY: RegisteredCategory[] = HOME_CATEGORIES.map(
  (cat) => ({
    ...cat,
    isLive: LIVE_CATEGORY_CODES.has(cat.code),
    href: `/grants/categories/${cat.slug}`,
    moduleId: `cat-${cat.code}`,
  })
);

export function getRegisteredCategoryBySlug(
  slug: string
): RegisteredCategory | null {
  return CATEGORY_REGISTRY.find((c) => c.slug === slug) ?? null;
}

export function getRegisteredCategoryByCode(
  code: string
): RegisteredCategory | null {
  return CATEGORY_REGISTRY.find((c) => c.code === code) ?? null;
}
