import type { CartConfig } from "@/types/momo";

/**
 * ============================================================================
 *  MOMO CART V1 — SINGLE EDITABLE CONFIG FILE
 * ============================================================================
 *  Before deploying to Vercel, update these 5 fields with your real details:
 *    1. `brandName` & `upiPayeeName` -> Your cart's real brand name
 *    2. `phoneDisplay` & `phoneTel`  -> Your calling number
 *    3. `ownerWhatsApp`              -> Digits only with 91 prefix (no +/spaces)
 *    4. `upiId`                      -> Your real UPI ID (e.g., yourname@okicici)
 *    5. `delhiLandmark` & `googleMapsUrl` -> Your exact cart location & Maps pin
 *    6. `ownerPin`                   -> Change the default 4-digit /owner PIN
 *    7. `siteUrl`                    -> Your live Vercel domain for SEO/sharing
 * ============================================================================
 */
export const cartConfig: CartConfig = {
  // 👇 1. Brand identity
  brandName: "Momo Cart V1",
  brandEyebrow: "DELHI • MADE FRESH",
  tagline: "Hot Steamed & Kurkure Momos • Made Fresh",
  cuisine: "Delhi Street Food & Momos",

  // 👇 2. Calling number (displayed in footer)
  phoneDisplay: "+91 96906 98696",
  phoneTel: "+919690698696",

  // 👇 3. Owner WhatsApp number — MUST include country code 91, digits only (no +, no spaces)
  // Example: "919811234567"
  ownerWhatsApp: "919690698696",

  // 👇 4. Zero-fee UPI payment details (used for GPay / PhonePe / Paytm deep link)
  // Replace with your real UPI ID before going live!
  upiId: "momocartv1@upi",
  upiPayeeName: "Momo Cart V1",

  // 👇 5. Delhi landmark & Google Maps pin
  delhiLandmark: "Near Metro Gate 2, Lajpat Nagar",
  address: {
    streetAddress: "Near Metro Gate 2, Central Market Road, Lajpat Nagar II",
    locality: "South Delhi",
    region: "Delhi",
    postalCode: "110024",
    country: "IN",
  },
  // Replace with your exact Google Maps Share link
  googleMapsUrl: "https://maps.google.com/?q=Lajpat+Nagar+Metro+Gate+2+New+Delhi",

  // 👇 6. Your deployed Vercel URL (used in OpenGraph & Schema.org JSON-LD)
  siteUrl: "https://momos000.vercel.app",
  priceRange: "₹",
  openingHoursText: "Open daily • 4:00 PM – 11:00 PM",

  // 👇 7. Simple 4-digit PIN for /owner panel (DEMO default — change before live use!)
  ownerPin: "1234",

  // Default cart status on first load (can be overridden live via /owner)
  defaultStatus: {
    isOpen: true,
    waitTimeMins: 6,
  },

  // 👇 Drop your cat meme picture at public/closed-cat.jpg to show when shut down
  closedMemeImage: "/closed-cat.jpg",
  defaultReopenMessage: "We'll open back up at 4:00 PM today!",

  spiceLevels: ["Mild", "Medium (Delhi Style)", "Extra Spicy"] as const,
  defaultSpiceLevel: "Medium (Delhi Style)",

  // One-tap upsell strip shown inside the Cart Drawer
  upsellItemIds: ["cold-coffee", "extra-fiery-red-chutney"] as const,

  categories: [
    { id: "all", label: "All" },
    { id: "steamed", label: "Steamed" },
    { id: "kurkure", label: "Kurkure / Crispy" },
    { id: "pan-fried", label: "Pan-Fried" },
    { id: "combos-drinks", label: "Combos & Drinks" },
  ] as const,

  // Edit prices, descriptions, badges, image paths (/public/menu/*), or stock status below
  menuItems: [
    {
      id: "veg-steamed-momos",
      name: "Veg Steamed Momos",
      description: "Thin-wrapped juicy cabbage, carrot & ginger momos served piping hot.",
      category: "steamed",
      isVeg: true,
      badge: "Best Seller",
      image: "/menu/veg-steamed.jpg",
      inStock: true,
      variants: [
        { id: "half", label: "Half", portionNote: "5 pcs", price: 40 },
        { id: "full", label: "Full", portionNote: "10 pcs", price: 70 },
      ],
    },
    {
      id: "paneer-steamed-momos",
      name: "Paneer Steamed Momos",
      description: "Soft malai paneer, fresh coriander & green chilli stuffing.",
      category: "steamed",
      isVeg: true,
      image: "/menu/paneer-steamed.jpg",
      inStock: true,
      variants: [
        { id: "half", label: "Half", portionNote: "5 pcs", price: 50 },
        { id: "full", label: "Full", portionNote: "10 pcs", price: 90 },
      ],
    },
    {
      id: "chicken-steamed-momos",
      name: "Chicken Steamed Momos",
      description: "Tender minced chicken with garlic, pepper & spring onion broth.",
      category: "steamed",
      isVeg: false,
      badge: "Crowd Fav",
      image: "/menu/chicken-steamed.jpg",
      inStock: true,
      variants: [
        { id: "half", label: "Half", portionNote: "5 pcs", price: 50 },
        { id: "full", label: "Full", portionNote: "10 pcs", price: 90 },
      ],
    },
    {
      id: "veg-kurkure-momos",
      name: "Veg Kurkure Momos",
      description: "Extra-crunchy cornflake batter fried golden with chatpata masala.",
      category: "kurkure",
      isVeg: true,
      image: "/menu/veg-kurkure.jpg",
      inStock: true,
      variants: [
        { id: "half", label: "Half", portionNote: "5 pcs", price: 60 },
        { id: "full", label: "Full", portionNote: "10 pcs", price: 110 },
      ],
    },
    {
      id: "paneer-kurkure-momos",
      name: "Paneer Kurkure Momos",
      description: "Crispy golden shell around rich spiced paneer filling & chaat dust.",
      category: "kurkure",
      isVeg: true,
      badge: "Must Try",
      image: "/menu/paneer-kurkure.jpg",
      inStock: true,
      variants: [
        { id: "half", label: "Half", portionNote: "5 pcs", price: 70 },
        { id: "full", label: "Full", portionNote: "10 pcs", price: 130 },
      ],
    },
    {
      id: "chicken-kurkure-momos",
      name: "Chicken Kurkure Momos",
      description: "Shatteringly crisp outside, juicy spiced chicken inside.",
      category: "kurkure",
      isVeg: false,
      badge: "Best Seller",
      image: "/menu/chicken-kurkure.jpg",
      inStock: true,
      variants: [
        { id: "half", label: "Half", portionNote: "5 pcs", price: 70 },
        { id: "full", label: "Full", portionNote: "10 pcs", price: 130 },
      ],
    },
    {
      id: "chilli-garlic-pan-fried-momos",
      name: "Chilli Garlic Pan-Fried Momos",
      description: "Wok-tossed momos glazed in fiery burnt-garlic chilli sauce & capsicum.",
      category: "pan-fried",
      isVeg: true,
      badge: "Spicy Hit",
      image: "/menu/chilli-pan-fried.jpg",
      inStock: true,
      variants: [
        { id: "veg", label: "Veg", portionNote: "8 pcs", price: 100, isVeg: true },
        { id: "chicken", label: "Chicken", portionNote: "8 pcs", price: 120, isVeg: false },
      ],
    },
    {
      id: "extra-fiery-red-chutney",
      name: "Extra Fiery Red Chutney",
      description: "Slow-roasted tomato, whole red chilli & garlic Delhi-style dip.",
      category: "combos-drinks",
      isVeg: true,
      basePrice: 10,
      badge: "Add-on",
      image: "/menu/red-chutney.jpg",
      inStock: true,
    },
    {
      id: "classic-mayonnaise-dip",
      name: "Classic Mayonnaise Dip",
      description: "Chilled creamy eggless mayo cup to cool down the spice.",
      category: "combos-drinks",
      isVeg: true,
      basePrice: 10,
      badge: "Add-on",
      image: "/menu/mayo-dip.jpg",
      inStock: true,
    },
    {
      id: "chilled-mint-mojito",
      name: "Chilled Mint Mojito",
      description: "Crushed fresh pudina, nimbu & fizzy soda served ice cold.",
      category: "combos-drinks",
      isVeg: true,
      basePrice: 49,
      image: "/menu/mint-mojito.jpg",
      inStock: true,
    },
    {
      id: "cold-coffee",
      name: "Cold Coffee",
      description: "Thick, frothy street-style cold coffee with rich cocoa finish.",
      category: "combos-drinks",
      isVeg: true,
      basePrice: 59,
      badge: "Best Seller",
      image: "/menu/cold-coffee.jpg",
      inStock: true,
    },
  ] as const,
};

/** Helper to format INR consistently */
export function formatINR(amount: number): string {
  return `₹${amount}`;
}
