export interface StoreProfile {
  id: "main";
  name: string;
  businessType: string;
  address: string;
  contact: string;
  logoBase64: string;
  qrisImageBase64?: string;
  updatedAt: string;
}

export interface AppSettings {
  id: "main";
  enableMember: boolean;
  enableShift: boolean;
  ownerPin: string | null;
  shiftPin: string | null;
  recoveryQuestion?: string | null;
  recoveryAnswer?: string | null;
  recoveryKey?: string | null;
}

export interface Product {
  id: number;
  name: string;
  category?: string;
  price: number;
  stock: number;
  createdAt: string;
  updatedAt: string;
}

export interface Promo {
  id: number;
  type: "item_discount" | "bundling" | "voucher";
  name: string;
  code?: string;
  discountType?: "percent" | "fixed";
  discountValue?: number;
  bundlePrice?: number;
  bundleItems?: Array<{ productId: number; qty: number }>;
  targetProductIds?: number[];
  minPurchase?: number;
  isActive: boolean;
  createdAt: string;
}

export interface Member {
  id: number;
  name: string;
  phone: string;
  isVerified: boolean;
  createdAt: string;
}

export interface Shift {
  id: number;
  status: "open" | "closed";
  startedAt: string;
  endedAt: string | null;
  totalRevenue: number;
  totalTransactions: number;
  totalItems: number;
}

export interface TransactionItem {
  type: "product" | "bundling";
  refId: number;
  name: string;
  normalPrice: number;
  finalPrice: number;
  qty: number;
  subtotal: number;
}

export interface Transaction {
  id: number;
  trxCode: string;
  shiftId: number | null;
  memberId: number | null;
  memberName?: string;
  memberPhone?: string;
  items: TransactionItem[];
  subtotal: number;
  itemDiscountTotal?: number;
  voucherDiscountTotal?: number;
  discountTotal: number;
  voucherCode?: string | null;
  total: number;
  paymentMethod?: "cash" | "qris";
  cashReceived: number;
  change: number;
  createdAt: string;
}
