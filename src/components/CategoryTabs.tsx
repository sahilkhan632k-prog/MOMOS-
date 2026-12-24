"use client";

import { Search, X } from "lucide-react";
import type { CategoryDefinition, CategoryId } from "@/types/momo";

interface CategoryTabsProps {
  categories: readonly CategoryDefinition[];
  activeCategory: CategoryId;
  onSelect: (category: CategoryId) => void;
  counts: Record<CategoryId, number>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function CategoryTabs({
  categories,
  activeCategory,
  onSelect,
  counts,
  searchQuery,
  onSearchChange,
}: CategoryTabsProps) {
  return (
    <div className="sticky top-0 z-30 border-y border-[#E8DFD1] bg-[#FBF7F0]/95 backdrop-blur-md">
      <div className="mx-auto max-w-2xl px-4 pb-2.5 pt-2.5">
        {/* Readable 48px Search Bar with explicit Clear label */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#6B6258]"
            aria-hidden="true"
          />
          <label htmlFor="menu-search" className="sr-only">
            Search menu items
          </label>
          <input
            id="menu-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && searchQuery) {
                e.preventDefault();
                onSearchChange("");
              }
            }}
            placeholder="Search momos, kurkure, drinks…"
            autoComplete="off"
            spellCheck={false}
            className="min-h-[48px] w-full rounded-xl border border-[#DFD5C7] bg-white pl-10 pr-24 text-[15px] font-medium text-[#1C1917] placeholder:text-[#6B6258] transition-colors focus:border-[#C83E2B] focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/15 [&::-webkit-search-cancel-button]:hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-1.5 top-1/2 inline-flex min-h-[38px] -translate-y-1/2 items-center gap-1 rounded-lg bg-[#F2EBE0] px-2.5 text-[13px] font-bold text-[#1C1917] transition hover:bg-[#E6DCD0] active:scale-95"
            >
              <X className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* One-Thumb 48px Category Pills */}
        <nav
          aria-label="Menu categories"
          className="no-scrollbar -mx-4 mt-2.5 flex items-center gap-2 overflow-x-auto px-4"
        >
          {categories.map((cat) => {
            const isActive = cat.id === activeCategory;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelect(cat.id)}
                aria-pressed={isActive}
                className={`inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[14.5px] font-bold whitespace-nowrap transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF7F0] ${
                  isActive
                    ? "bg-[#1C1917] text-[#FBF7F0]"
                    : "border border-[#DFD5C7] bg-white text-[#4F473F] hover:border-[#1C1917]/40 hover:text-[#1C1917]"
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`font-mono text-[12px] font-semibold tabular-nums ${
                    isActive ? "text-[#FBF7F0]/80" : "text-[#6B6258]"
                  }`}
                >
                  {counts[cat.id] ?? 0}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
