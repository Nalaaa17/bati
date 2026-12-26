import type { Product } from "./types";

export const BUSINESS_TYPES = ["FnB", "Jasa", "Barang"] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const CATEGORY_PRESETS: Record<BusinessType, string[]> = {
  FnB: ["Makanan", "Minuman", "Camilan", "Lainnya"],
  Jasa: ["Layanan Utama", "Paket", "Tambahan", "Lainnya"],
  Barang: ["Produk Utama", "Aksesoris", "Paket", "Lainnya"],
};

export function resolveBusinessType(raw?: string): BusinessType {
  if (raw === "Jasa" || raw === "Barang" || raw === "FnB") {
    return raw;
  }
  return "FnB";
}

export function getDefaultCategory(businessType?: string): string {
  const resolved = resolveBusinessType(businessType);
  return CATEGORY_PRESETS[resolved][0];
}

export function getCategoriesForBusiness(
  businessType?: string,
  products: Product[] = []
): string[] {
  const resolved = resolveBusinessType(businessType);
  const base = [...CATEGORY_PRESETS[resolved]];
  for (const p of products) {
    const cat = p.category?.trim();
    if (cat && !base.includes(cat)) {
      base.push(cat);
    }
  }
  return base;
}
