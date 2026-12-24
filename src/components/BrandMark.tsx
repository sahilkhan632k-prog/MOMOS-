interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Circular QSR packaging-stamp emblem depicting a pleated momo with rising steam lines.
 */
export function BrandMark({ size = "md", className = "" }: BrandMarkProps) {
  const dimensions =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
        ? "h-12 w-12"
        : "h-11 w-11";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${dimensions} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
      >
        {/* Outer stamp seal */}
        <circle cx="24" cy="24" r="22.5" fill="#C83E2B" />
        {/* Inner fine stitched ring */}
        <circle
          cx="24"
          cy="24"
          r="18.75"
          stroke="#FBF7F0"
          strokeWidth="1.2"
          strokeDasharray="2.2 2.2"
          opacity="0.82"
        />

        {/* Rising steam curls */}
        <path
          d="M19 16.5C18.2 14.9 19.8 13.7 19 12"
          stroke="#FBF7F0"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M24 15.2C23.1 13.4 24.9 12.1 24 10.2"
          stroke="#FBF7F0"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M29 16.5C28.2 14.9 29.8 13.7 29 12"
          stroke="#FBF7F0"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Pleated momo silhouette */}
        <path
          d="M13 29.5C13 23.2 17.7 18.8 24 18.8C30.3 18.8 35 23.2 35 29.5C35 31.8 33.4 33.2 31.2 33.2H16.8C14.6 33.2 13 31.8 13 29.5Z"
          fill="#FBF7F0"
        />

        {/* Subtle hand-pinched pleat lines */}
        <path
          d="M24 18.9V25.2"
          stroke="#C83E2B"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M19.8 20.1L21.5 25.4"
          stroke="#C83E2B"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M28.2 20.1L26.5 25.4"
          stroke="#C83E2B"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M16.2 23.4L19 26.8"
          stroke="#C83E2B"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M31.8 23.4L29 26.8"
          stroke="#C83E2B"
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        {/* Base plate line */}
        <path
          d="M15.5 35.8H32.5"
          stroke="#FBF7F0"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.9"
        />
      </svg>
    </span>
  );
}
