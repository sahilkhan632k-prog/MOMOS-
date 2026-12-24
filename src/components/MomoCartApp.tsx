"use client";

import { useMemo, useState } from "react";
import { Flame, MapPin, Phone } from "lucide-react";
import { cartConfig } from "@/config/cartConfig";
import { buildUpiDeepLink, buildWhatsAppOrderUrl } from "@/lib/order";
import { cleanVoiceSearchQuery, parseVoiceOrder } from "@/lib/voiceOrder";
import { useCartStore } from "@/hooks/useCartStore";
import { StatusHeader } from "@/components/StatusHeader";
import { CategoryTabs } from "@/components/CategoryTabs";
import { MenuItemCard } from "@/components/MenuItemCard";
import { CartBar } from "@/components/CartBar";
import { CartDrawer } from "@/components/CartDrawer";
import { OrderTokenView } from "@/components/OrderTokenView";
import { ClosedShopOverlay } from "@/components/ClosedShopOverlay";
import type { CategoryId, MenuItem, PaymentMethod, SpiceLevel } from "@/types/momo";

interface MenuSectionGroup {
  id: Exclude<CategoryId, "all">;
  label: string;
  items: MenuItem[];
}

function matchesSearch(
  item: MenuItem,
  categoryLabel: string,
  normalizedQuery: string
): boolean {
  if (!normalizedQuery) return true;
  const dietaryKeywords = [
    item.isVeg ? "veg vegetarian pure veg" : "non-veg non veg chicken",
    item.variants?.some((v) => v.isVeg === false) ? "non-veg non veg chicken" : "",
    item.variants?.some((v) => v.isVeg === true) ? "veg vegetarian" : "",
  ].join(" ");
  const haystack = [
    item.name,
    item.description,
    item.badge ?? "",
    categoryLabel,
    dietaryKeywords,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(normalizedQuery);
}

interface MomoCartAppProps {
  /** Map of item.id -> true when the photo file exists in /public/menu/ */
  availableImages: Record<string, boolean>;
  /** True when /public/closed-cat.jpg (or configured closedMemeImage) exists */
  hasClosedMeme?: boolean;
}

export function MomoCartApp({
  availableImages,
  hasClosedMeme = false,
}: MomoCartAppProps) {
  const {
    hydrated,
    cart,
    totals,
    activeOrder,
    ownerOverrides,
    isItemSoldOut,
    getItemQuantity,
    getItemTotalQuantity,
    addItem,
    decrementItem,
    incrementLineByKey,
    decrementLineByKey,
    removeLineByKey,
    clearCart,
    placeOrder,
    markOrderUpiPaid,
    dismissActiveOrder,
  } = useCartStore();

  const [activeCategory, setActiveCategory] = useState<CategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showTokenView, setShowTokenView] = useState(false);
  const [peekClosedMenu, setPeekClosedMenu] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryId, number> = {
      all: 0,
      steamed: 0,
      kurkure: 0,
      "pan-fried": 0,
      "combos-drinks": 0,
    };
    const labelMap = Object.fromEntries(
      cartConfig.categories.map((c) => [c.id, c.label])
    );
    for (const item of cartConfig.menuItems) {
      const catLabel = labelMap[item.category] ?? "";
      if (!normalizedQuery || matchesSearch(item, catLabel, normalizedQuery)) {
        counts[item.category] += 1;
        counts.all += 1;
      }
    }
    return counts;
  }, [normalizedQuery]);

  // Group items by category so the menu reads like a clean editorial board
  const visibleSections = useMemo<MenuSectionGroup[]>(() => {
    const targetCategories = cartConfig.categories.filter(
      (cat): cat is { id: Exclude<CategoryId, "all">; label: string } =>
        cat.id !== "all" && (activeCategory === "all" || cat.id === activeCategory)
    );

    return targetCategories
      .map((cat) => ({
        id: cat.id,
        label: cat.label,
        items: cartConfig.menuItems.filter(
          (item) =>
            item.category === cat.id &&
            matchesSearch(item, cat.label, normalizedQuery)
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [activeCategory, normalizedQuery]);

  const handlePlaceOrder = (payload: {
    spiceLevel: SpiceLevel;
    customerName: string;
    customerPhone: string;
    paymentMethod: PaymentMethod;
  }) => {
    const created = placeOrder(payload);
    if (created) {
      setDrawerOpen(false);
      setShowTokenView(true);
      window.scrollTo({ top: 0, behavior: "smooth" });

      // Launch the chosen action immediately inside the same tap (no extra click).
      if (payload.paymentMethod === "cart") {
        const waUrl = buildWhatsAppOrderUrl(created);
        window.open(waUrl, "_blank", "noopener,noreferrer");
      } else {
        // Using a direct anchor click / location handoff avoids blank tabs on mobile browsers.
        const upiUrl = buildUpiDeepLink({
          totalAmount: created.totalAmount,
          token: created.token,
        });
        window.location.href = upiUrl;
      }
    }
  };

  const handleStartFreshOrder = () => {
    dismissActiveOrder();
    setShowTokenView(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleVoiceTranscript = (
    transcript: string
  ): { status: "added" | "sold-out" | "searched"; message: string } => {
    const parsedOrder = parseVoiceOrder(transcript);

    if (parsedOrder) {
      if (isItemSoldOut(parsedOrder.item.id)) {
        setActiveCategory("all");
        setSearchQuery(parsedOrder.item.name);
        return {
          status: "sold-out",
          message: `Sorry, ${parsedOrder.item.name} is currently Sold Out.`,
        };
      }

      if (!ownerOverrides.isOpen) {
        setActiveCategory("all");
        setSearchQuery(parsedOrder.item.name);
        return {
          status: "sold-out",
          message: "Cart is closed right now — showing the dish to browse.",
        };
      }

      for (let i = 0; i < parsedOrder.quantity; i += 1) {
        addItem(parsedOrder.item, parsedOrder.variant);
      }

      setActiveCategory("all");
      setSearchQuery("");
      const variantText = parsedOrder.variant
        ? ` (${parsedOrder.variant.label})`
        : "";
      return {
        status: "added",
        message: `Added ${parsedOrder.quantity}× ${parsedOrder.item.name}${variantText} to your order!`,
      };
    }

    const cleaned = cleanVoiceSearchQuery(transcript);
    setActiveCategory("all");
    setSearchQuery(cleaned);
    return {
      status: "searched",
      message: `Showing results for "${cleaned}"`,
    };
  };

  const isDisplayingToken = Boolean(hydrated && activeOrder && showTokenView);
  const isShowingShutdownScreen = Boolean(
    hydrated && !ownerOverrides.isOpen && !isDisplayingToken && !peekClosedMenu
  );

  return (
    <div className="min-h-dvh bg-[#FBF7F0] text-[#1C1917]">
      <StatusHeader
        isOpen={ownerOverrides.isOpen}
        waitTimeMins={ownerOverrides.waitTimeMins}
        activeToken={!showTokenView ? activeOrder?.token : null}
        onViewToken={() => {
          setShowTokenView(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      {isShowingShutdownScreen ? (
        <main>
          <ClosedShopOverlay
            reopenMessage={ownerOverrides.reopenMessage}
            memeExists={hasClosedMeme}
            onPeekMenu={() => setPeekClosedMenu(true)}
          />
        </main>
      ) : isDisplayingToken && activeOrder ? (
        <main>
          <OrderTokenView
            order={activeOrder}
            onMarkUpiPaid={markOrderUpiPaid}
            onBackToMenu={() => {
              setShowTokenView(false);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onStartFreshOrder={handleStartFreshOrder}
          />
        </main>
      ) : (
        <>
          {/* Sticky Frosted-Glass Search, Voice Mic & Category Filter Strip */}
          <CategoryTabs
            categories={cartConfig.categories}
            activeCategory={activeCategory}
            onSelect={setActiveCategory}
            counts={categoryCounts}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onVoiceTranscript={handleVoiceTranscript}
          />

          <main
            className={`mx-auto max-w-2xl px-4 pt-2.5 ${
              totals.totalItems > 0 ? "pb-32" : "pb-16"
            }`}
          >
            {/* Compact Cart Closed Notice */}
            {hydrated && !ownerOverrides.isOpen && (
              <div className="mb-3 rounded-xl border border-[#D9CFC0] bg-[#F2EBE0] px-3.5 py-2 text-[12.5px] font-medium text-[#4F473F]">
                <strong className="font-bold text-[#1C1917]">
                  We&apos;re currently closed.
                </strong>{" "}
                Browse the board — {cartConfig.openingHoursText}.
              </div>
            )}

            {/* One-line Chef's Note / Spice Guide Strip */}
            <div
              className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-y border-[#E8DFD1] bg-[#F5EFE5]/75 px-2 py-2 text-[13px]"
              role="note"
              aria-label="Chef's Note and Spice Guide"
            >
              <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-extrabold uppercase tracking-wide text-[#C83E2B]">
                <Flame className="h-3.5 w-3.5 fill-[#C83E2B]" />
                <span>Spice</span>
              </span>
              <span className="text-[#C8BCB0]" aria-hidden="true">
                |
              </span>
              <span className="shrink-0 font-semibold text-[#4F473F]">
                Mild 🌶️
              </span>
              <span className="text-[#C8BCB0]" aria-hidden="true">
                •
              </span>
              <span className="shrink-0 font-bold text-[#1C1917]">
                Medium 🌶️🌶️
              </span>
              <span className="text-[#C8BCB0]" aria-hidden="true">
                •
              </span>
              <span className="shrink-0 font-bold text-[#C83E2B]">
                Spicy 🌶️🌶️🌶️
              </span>
            </div>

            {/* Editorial Menu Board Sections */}
            {visibleSections.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-[#D9CFC0] bg-white px-5 py-10 text-center">
                <p className="font-display text-[17px] font-bold text-[#1C1917]">
                  No dishes match &ldquo;{searchQuery.trim()}&rdquo;
                </p>
                <p className="mt-1 text-[13px] text-[#6B6258]">
                  {activeCategory !== "all" && categoryCounts.all > 0
                    ? `Found ${categoryCounts.all} matching ${
                        categoryCounts.all === 1 ? "dish" : "dishes"
                      } in other categories.`
                    : "Try searching for momos, paneer, chicken, kurkure, or coffee."}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {activeCategory !== "all" && categoryCounts.all > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveCategory("all")}
                      className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#1C1917] px-4 text-[13px] font-semibold text-[#FBF7F0] transition active:scale-[0.98]"
                    >
                      Show all ({categoryCounts.all})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveCategory("all");
                    }}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#E8DFD1] bg-[#FBF7F0] px-4 text-[13px] font-semibold text-[#1C1917] transition hover:border-[#C83E2B]/40 active:scale-[0.98]"
                  >
                    Clear search
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-6">
                {visibleSections.map((section, sectionIdx) => (
                  <section
                    key={section.id}
                    aria-labelledby={`section-${section.id}`}
                  >
                    {/* Subtle Section Header with Hairline Rule & Item Count */}
                    <div className="flex items-center gap-3 border-b border-[#1C1917]/20 pb-1.5">
                      <h2
                        id={`section-${section.id}`}
                        className="font-display shrink-0 text-[18px] font-extrabold leading-none tracking-[-0.02em] text-[#1C1917]"
                      >
                        {section.label}
                      </h2>
                      <span className="h-px flex-1 bg-transparent" aria-hidden="true" />
                      <span className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B6258] tabular-nums">
                        {String(section.items.length).padStart(2, "0")}{" "}
                        {section.items.length === 1 ? "item" : "items"}
                      </span>
                    </div>

                    {/* Horizontal Menu Rows Divided by Hairline #E8DFD1 Rules */}
                    <div className="divide-y divide-[#E8DFD1] border-b border-[#E8DFD1]">
                      {section.items.map((item, itemIdx) => (
                        <MenuItemCard
                          key={item.id}
                          item={item}
                          isSoldOut={isItemSoldOut(item.id)}
                          imageExists={Boolean(availableImages[item.id])}
                          eagerImage={sectionIdx === 0 && itemIdx < 4}
                          getQuantity={getItemQuantity}
                          getTotalQuantity={getItemTotalQuantity}
                          onAdd={addItem}
                          onDecrement={decrementItem}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {/* Minimalist Restaurant Footer */}
            <footer className="mt-12 border-t border-[#E8DFD1] pt-7">
              <div className="flex flex-col items-center text-center">
                <p className="font-display text-[17px] font-extrabold tracking-[-0.02em] text-[#1C1917]">
                  {cartConfig.brandName}
                </p>
                <p className="mt-1 text-[12.5px] font-medium text-[#6B6258]">
                  {cartConfig.delhiLandmark}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[#8E8275]">
                  {cartConfig.openingHoursText}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 text-[12.5px] font-semibold text-[#1C1917]">
                  <a
                    href={cartConfig.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E8DFD1] bg-white px-3.5 transition hover:border-[#C83E2B]/40 hover:text-[#C83E2B] active:scale-[0.98]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#C83E2B]" />
                    <span>Directions</span>
                  </a>
                  <a
                    href={`tel:${cartConfig.phoneTel}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E8DFD1] bg-white px-3.5 font-mono text-[12px] tabular-nums transition hover:border-[#15803D]/40 hover:text-[#15803D] active:scale-[0.98]"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#15803D]" />
                    <span>{cartConfig.phoneDisplay}</span>
                  </a>
                </div>
              </div>
            </footer>
          </main>
        </>
      )}

      {/* Floating Dark Pill Cart Bar */}
      {!isDisplayingToken && !isShowingShutdownScreen && hydrated && (
        <CartBar
          totalItems={totals.totalItems}
          totalAmount={totals.totalAmount}
          onOpenCart={() => setDrawerOpen(true)}
        />
      )}

      {/* Slide-up Cart Drawer */}
      <CartDrawer
        isOpen={drawerOpen}
        isStoreOpen={ownerOverrides.isOpen}
        waitTimeMins={ownerOverrides.waitTimeMins}
        cart={cart}
        totalItems={totals.totalItems}
        totalAmount={totals.totalAmount}
        isItemSoldOut={isItemSoldOut}
        getItemQuantity={getItemQuantity}
        onClose={() => setDrawerOpen(false)}
        onAddMenuItem={addItem}
        onIncrementKey={incrementLineByKey}
        onDecrementKey={decrementLineByKey}
        onRemoveKey={removeLineByKey}
        onClearCart={clearCart}
        onPlaceOrder={handlePlaceOrder}
      />
    </div>
  );
}
