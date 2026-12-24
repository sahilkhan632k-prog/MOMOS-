import { cartConfig } from "@/config/cartConfig";
import type { MenuItem, MenuVariant } from "@/types/momo";

export interface VoiceOrderMatch {
  item: MenuItem;
  variant?: MenuVariant;
  quantity: number;
}

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  ek: 1,
  single: 1,
  two: 2,
  do: 2,
  double: 2,
  three: 3,
  teen: 3,
  four: 4,
  char: 4,
  chaar: 4,
  five: 5,
  paanch: 5,
  panch: 5,
  six: 6,
  chhe: 6,
};

const ORDER_INTENT_PATTERN =
  /\b(add|order|give|want|get|put|need|pack|bhej|lana|dedo|de do|chahiye|karo|lagao|ek|do|teen|char|chaar|paanch|panch|one|two|three|four|five|\d+)\b/i;

const STOP_WORDS = new Set([
  "add",
  "order",
  "give",
  "me",
  "please",
  "plz",
  "i",
  "want",
  "need",
  "get",
  "put",
  "a",
  "an",
  "the",
  "of",
  "to",
  "my",
  "cart",
  "plate",
  "plates",
  "glass",
  "cup",
  "pcs",
  "piece",
  "pieces",
  "and",
  "for",
  "bhej",
  "dedo",
  "de",
  "do",
  "ek",
  "chahiye",
  "karo",
  "lagao",
  "lana",
]);

// Common voice transcription aliases for Delhi street-food items
const SYNONYM_MAP: Record<string, string> = {
  momo: "momos",
  momoz: "momos",
  steam: "steamed",
  steaming: "steamed",
  crispy: "kurkure",
  crunchy: "kurkure",
  kurkura: "kurkure",
  pan: "pan-fried",
  fried: "pan-fried",
  chilli: "chilli",
  chili: "chilli",
  mayo: "mayonnaise",
  mayonnaise: "mayonnaise",
  chatni: "chutney",
  chutni: "chutney",
  laal: "red",
  lal: "red",
  pudina: "mint",
  thanda: "cold",
  kafi: "coffee",
  cofi: "coffee",
  aadha: "half",
  adha: "half",
  murga: "chicken",
  veg: "veg",
  veggie: "veg",
  vegetarian: "veg",
};

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => SYNONYM_MAP[word] ?? word);
}

/**
 * Cleans spoken phrases into a concise search query when the user just says
 * something like "show me kurkure" or "search paneer momos".
 */
export function cleanVoiceSearchQuery(transcript: string): string {
  const cleaned = transcript
    .trim()
    .replace(/^(search|find|show me|show|look for)\s+/i, "")
    .replace(/[.,!?]+$/, "")
    .trim();
  return cleaned;
}

/**
 * Parses a spoken command like "add 2 full chicken kurkure momos" or
 * "ek half paneer steamed" into a structured menu match.
 * Returns null if the phrase looks like a plain browse/search query.
 */
export function parseVoiceOrder(transcript: string): VoiceOrderMatch | null {
  const raw = transcript.trim();
  if (!raw) return null;

  const hasOrderIntent = ORDER_INTENT_PATTERN.test(raw);
  if (!hasOrderIntent) return null;

  const tokens = tokenize(raw);

  // Detect quantity (1..10)
  let quantity = 1;
  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) {
      const parsed = Number.parseInt(tok, 10);
      if (parsed >= 1 && parsed <= 10) {
        quantity = parsed;
        break;
      }
    }
    if (NUMBER_WORDS[tok] !== undefined) {
      quantity = NUMBER_WORDS[tok];
      break;
    }
  }

  // Filter out filler/quantity tokens for dish matching
  const contentTokens = tokens.filter(
    (t) =>
      !STOP_WORDS.has(t) &&
      !/^\d+$/.test(t) &&
      NUMBER_WORDS[t] === undefined
  );

  // If the user explicitly said "half" or "full"
  const wantsHalf = tokens.includes("half");
  const wantsFull = tokens.includes("full");
  const wantsVeg = tokens.includes("veg");
  const wantsChicken = tokens.includes("chicken");

  let bestItem: MenuItem | null = null;
  let bestScore = 0;

  for (const item of cartConfig.menuItems) {
    const itemTokens = new Set(
      tokenize(`${item.name} ${item.category.replace("-", " ")}`)
    );
    let score = 0;

    for (const tok of contentTokens) {
      if (tok === "half" || tok === "full") continue;
      if (itemTokens.has(tok)) {
        // Distinguish key dish modifiers heavily so paneer/chicken/veg don't collide
        if (
          tok === "paneer" ||
          tok === "chicken" ||
          tok === "veg" ||
          tok === "kurkure" ||
          tok === "steamed" ||
          tok === "pan-fried" ||
          tok === "chutney" ||
          tok === "mayonnaise" ||
          tok === "mojito" ||
          tok === "coffee"
        ) {
          score += 4;
        } else {
          score += 1.5;
        }
      }
    }

    // Penalize veg/non-veg mismatch on single-diet items
    if (!item.variants?.some((v) => v.id === "chicken")) {
      if (wantsChicken && item.isVeg) score -= 3;
      if (wantsVeg && !item.isVeg) score -= 3;
    }

    // Require at least one meaningful dish-keyword match (score >= 4)
    if (score >= 4 && score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  if (!bestItem) return null;

  let variant: MenuVariant | undefined;
  if (bestItem.variants && bestItem.variants.length > 0) {
    if (wantsHalf) {
      variant = bestItem.variants.find((v) => v.id === "half");
    } else if (wantsFull) {
      variant = bestItem.variants.find((v) => v.id === "full");
    } else if (wantsChicken) {
      variant = bestItem.variants.find((v) => v.id === "chicken");
    } else if (wantsVeg) {
      variant = bestItem.variants.find((v) => v.id === "veg");
    }
    variant = variant ?? bestItem.variants[0];
  }

  return { item: bestItem, variant, quantity };
}
