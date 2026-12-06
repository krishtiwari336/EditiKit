interface EditikitLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export function EditikitLogo({ size = 'md', showWordmark = true }: EditikitLogoProps) {
  const iconDim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const textClass =
    size === 'sm'
      ? 'text-base'
      : size === 'lg'
      ? 'text-2xl'
      : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDim} shrink-0`}
        aria-hidden="true"
      >
        {/* Rounded light blue emblem */}
        <rect x="2" y="2" width="40" height="40" rx="11" fill="#BFE7FF" />
        {/* Clean academic document sheet */}
        <path
          d="M11 14.5C11 12.8431 12.3431 11.5 14 11.5H24.5L30.5 17.5V31.5C30.5 33.1569 29.1569 34.5 27.5 34.5H14C12.3431 34.5 11 33.1569 11 31.5V14.5Z"
          fill="#FFFFFF"
          stroke="#2476A8"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Folded corner */}
        <path
          d="M24.5 11.5V17.5H30.5"
          stroke="#2476A8"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Subtle mortarboard cap crowning the document top-left */}
        <path
          d="M19 6.5L26.5 9.8L19 13.1L11.5 9.8L19 6.5Z"
          fill="#2476A8"
        />
        <path
          d="M26.5 9.8V13.2"
          stroke="#FFD166"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="26.5" cy="13.8" r="1.2" fill="#FFD166" />
        {/* Document text lines */}
        <path
          d="M15 21H22.5M15 25H20.5M15 29H19"
          stroke="#2476A8"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Golden yellow fountain pen refining the manuscript */}
        <g transform="translate(21, 19) rotate(0)">
          <path
            d="M12.5 2.2L15.8 5.5L6.8 14.5L2.2 15.8L3.5 11.2L12.5 2.2Z"
            fill="#FFD166"
            stroke="#183247"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M10.4 4.3L13.7 7.6"
            stroke="#183247"
            strokeWidth="1.4"
          />
          <circle cx="5.2" cy="12.8" r="0.9" fill="#183247" />
        </g>
      </svg>
      {showWordmark && (
        <span
          className={`font-display font-extrabold tracking-tight text-[#183247] ${textClass}`}
        >
          EDITI<span className="text-[#2476A8]">KIT</span>
        </span>
      )}
    </span>
  );
}
