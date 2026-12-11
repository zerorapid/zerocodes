export function BrandLogo({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 431 120"
      fill="none"
      role="img"
      aria-label="Zero Codes"
      className={className}
    >
      <g transform="translate(28, 30)">
        <g transform="translate(0.00, 0.00) scale(2.5000)" color="#972093">
          <path
            fill="currentColor"
            d="M7 17h2v3H7v2H4v-2H2v-3h2v-2h3zm6 5h-2v-3h2zm4 0h-2v-5h2zm5 0h-2v-2h2zm-9-5h-2v-2h2zm9 0h-5v-2h5zM4 13H2v-2h2zm7 0H6v-2h5zm7 0h-3v-2h3zm4 0h-2v-2h2zm-9-2h-2V6h2zM7 4h2v3H7v2H4V7H2V4h2V2h3zm13 0h2v3h-2v2h-3V7h-2V4h2V2h3zm-7 0h-2V2h2z"
          />
        </g>
      </g>
      <text
        x="108"
        y="78"
        textAnchor="start"
        fontFamily="'Geist Pixel', 'Jost', sans-serif"
        fontSize="54"
        fontWeight="700"
        letterSpacing="-1.2"
      >
        <tspan fill="#09090B">Zero</tspan>
        <tspan fill="#972093"> Codes</tspan>
      </text>
    </svg>
  );
}
