interface BrandMarkProps {
  invert?: boolean;
  showText?: boolean;
}

/**
 * Clean geometric GNEXIA monogram (four connected nodes representing
 * Discover, Analyse, Write, Publish) + wordmark.
 */
export function BrandMark({ invert = false, showText = true }: BrandMarkProps) {
  const strokeMain = invert ? '#FFFFFF' : '#10253F';
  const accent = '#18A6A6';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="25"
          height="25"
          rx="6"
          stroke={invert ? 'rgba(255,255,255,0.22)' : '#DCE3EC'}
          strokeWidth="1.5"
        />
        <path
          d="M8.5 14L14 8.5L19.5 14L14 19.5L8.5 14Z"
          stroke={strokeMain}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="14" cy="8.5" r="2" fill={accent} />
        <circle cx="19.5" cy="14" r="1.75" fill={strokeMain} />
        <circle cx="14" cy="19.5" r="1.75" fill={strokeMain} />
        <circle cx="8.5" cy="14" r="1.75" fill={strokeMain} />
      </svg>
      {showText ? (
        <span
          className={`text-lg font-bold tracking-[-0.03em] leading-none whitespace-nowrap shrink-0 ${
            invert ? 'text-white' : 'text-[#10253F]'
          }`}
        >
          GNEXIA
        </span>
      ) : null}
    </span>
  );
}
