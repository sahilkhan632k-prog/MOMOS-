interface DietaryBadgeProps {
  isVeg: boolean;
  showLabel?: boolean;
}

/**
 * Standard Indian FSSAI-style dietary square indicator tuned to the editorial palette:
 * - Veg: Deep Coriander Green (#15803D)
 * - Non-Veg: Terracotta Chili (#C83E2B)
 */
export function DietaryBadge({ isVeg, showLabel = false }: DietaryBadgeProps) {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5"
      aria-label={isVeg ? "Pure Vegetarian" : "Non-Vegetarian"}
    >
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-[3px] border-[1.5px] bg-white ${
          isVeg ? "border-[#15803D]" : "border-[#C83E2B]"
        }`}
      >
        {isVeg ? (
          <span className="h-2 w-2 rounded-full bg-[#15803D]" />
        ) : (
          <span className="h-0 w-0 border-x-[3.5px] border-b-[6.5px] border-x-transparent border-b-[#C83E2B]" />
        )}
      </span>
      {showLabel && (
        <span
          className={`text-[11px] font-semibold uppercase tracking-wide ${
            isVeg ? "text-[#15803D]" : "text-[#C83E2B]"
          }`}
        >
          {isVeg ? "Veg" : "Non-Veg"}
        </span>
      )}
    </span>
  );
}
