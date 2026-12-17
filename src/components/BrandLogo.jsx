export function SunburstIcon({ className = 'h-7 w-7' }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="10.5" fill="#DF8A64" />
      <circle cx="18" cy="18" r="7.5" fill="#F2AE8B" />
      <path
        d="M18 2.5L20 6.5M18 33.5L20 29.5M2.5 18L6.5 16M33.5 18L29.5 16M7 7L10 9.5M29 29L26 26.5M29 7L26 9.5M7 29L10 26.5"
        stroke="#DF8A64"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="15.2" cy="16.8" r="1.1" fill="#2D231E" />
      <circle cx="20.8" cy="16.8" r="1.1" fill="#2D231E" />
      <path
        d="M15.8 20.2C16.5 21.1 19.5 21.1 20.2 20.2"
        stroke="#2D231E"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function BrandLogo({ size = 'md' }) {
  return (
    <div className="inline-flex items-center gap-2">
      <SunburstIcon className={size === 'sm' ? 'h-6 w-6' : 'h-7 w-7'} />
      <span
        className={`font-bold tracking-tight text-[#2D231E] ${
          size === 'sm' ? 'text-base' : 'text-lg'
        }`}
      >
        dailysync
      </span>
    </div>
  );
}

