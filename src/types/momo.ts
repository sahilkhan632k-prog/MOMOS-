export type CategoryId =
  | "all"
  | "steamed"
  | "kurkure"
  | "pan-fried"
  | "combos-drinks";

export type DietaryType = "veg" | "non-veg";

export type SpiceLevel = "Mild" | "Medium (Delhi Style)" | "Extra Spicy";

export type PaymentMethod = "upi" | "cart";

export type PaymentStatus =
  | "Pending UPI Payment"
  | "UPI Payment Marked Paid (Verify at Cart)"
  | "Pay at Cart (Cash / QR)";

export type OrderKitchenStatus = "new" | "preparing" | "ready" | "completed";

export interface MenuVariant {
  /** Stable ID used inside the cart key (e.g., "half", "full", "veg", "chicken") */
  id: string;
  /** Short pill label shown on the toggle button (e.g., "Half (4 pcs)" or "Veg") */
  label: string;
  /** Compact piece/portion note shown beneath the toggle when helpful */
  portionNote?: string;
  /** Selling price in INR */
  price: number;
  /** Overrides item-level dietary badge when variants differ (e.g., Veg vs Chicken) */
  isVeg?: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: Exclude<CategoryId, "all">;
  isVeg: boolean;
  /** Single-price items use basePrice; multi-variant items define variants */
  basePrice?: number;
  variants?: MenuVariant[];
  /** Optional short badge such as "Best Seller", "Fresh Batch", or "Add-on" */
  badge?: string;
  /** Path inside /public/menu/ (e.g., "/menu/veg-steamed.jpg") — falls back cleanly until added */
  image: string;
  /** Default stock status before any /owner localStorage override */
  inStock: boolean;
}

export interface CategoryDefinition {
  id: CategoryId;
  label: string;
}

export interface CartConfig {
  brandName: string;
  /** Short tracked eyebrow above the wordmark (e.g., "DELHI • MADE FRESH") */
  brandEyebrow: string;
  tagline: string;
  /** Short legal/display cuisine label for SEO schema */
  cuisine: string;
  /** 10-digit Indian phone number formatted for display */
  phoneDisplay: string;
  /** Phone number in E.164 format for tel: links and SEO schema */
  phoneTel: string;
  /** Digits-only WhatsApp number with country code 91 (no + or spaces) */
  ownerWhatsApp: string;
  /** Direct merchant/owner UPI ID for zero-fee upi://pay deep links */
  upiId: string;
  /** Name displayed inside GPay / PhonePe / Paytm */
  upiPayeeName: string;
  /** Current cart location label shown in the sticky header */
  delhiLandmark: string;
  /** Full address details used in footer & Schema.org/Restaurant JSON-LD */
  address: {
    streetAddress: string;
    locality: string;
    region: string;
    postalCode: string;
    country: string;
  };
  /** Google Maps link to your cart pin */
  googleMapsUrl: string;
  /** Public deployment URL (update after deploying to Vercel) */
  siteUrl: string;
  /** Price range shown in SEO schema */
  priceRange: string;
  /** Opening hours note shown in header/footer */
  openingHoursText: string;
  /** Simple 4-digit PIN for /owner panel (demo default — change before going live!) */
  ownerPin: string;
  /** Default live cart status (can be overridden by /owner in localStorage) */
  defaultStatus: {
    isOpen: boolean;
    waitTimeMins: number;
  };
  /** Optional cat meme image path inside /public/ shown when business is shut down */
  closedMemeImage: string;
  /** Default message shown below the closed cat meme */
  defaultReopenMessage: string;
  /** Spice options inside the Cart Drawer */
  spiceLevels: readonly SpiceLevel[];
  defaultSpiceLevel: SpiceLevel;
  /** Upsell item IDs shown in the Cart Drawer one-tap strip */
  upsellItemIds: readonly string[];
  categories: readonly CategoryDefinition[];
  menuItems: readonly MenuItem[];
}

export interface CartLineItem {
  /** Unique key combining itemId + variantId */
  key: string;
  itemId: string;
  name: string;
  variantId?: string;
  variantLabel?: string;
  price: number;
  quantity: number;
  isVeg: boolean;
}

export interface OwnerOverrides {
  isOpen: boolean;
  waitTimeMins: number;
  /** Optional custom reopen time/note shown on the shutdown cat-meme screen */
  reopenMessage?: string;
  /** Map of itemId -> true when marked Sold Out */
  soldOutIds: Record<string, boolean>;
  updatedAt: string;
}

export interface OrderRecord {
  /** Optional Supabase UUID row ID when synced to the cloud */
  dbId?: string;
  /** 3-digit daily-style token (e.g., "T-104") */
  token: string;
  items: CartLineItem[];
  totalAmount: number;
  totalItems: number;
  spiceLevel: SpiceLevel;
  customerName?: string;
  customerPhone?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  /** Optional kitchen workflow status managed inside the separate /admin portal */
  kitchenStatus?: OrderKitchenStatus;
  waitTimeMins: number;
  createdAt: string;
  delhiLandmark: string;
}
