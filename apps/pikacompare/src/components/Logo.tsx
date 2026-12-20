// Our own mark: a yellow price tag with a lightning bolt. Not any character's likeness, not anyone's logo.
export default function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M6 22 22 6h18a2 2 0 0 1 2 2v18L26 42a3 3 0 0 1-4.2 0L6 26.2a3 3 0 0 1 0-4.2Z" fill="#ffcb05" stroke="#1d2c5e" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="34" cy="14" r="3.2" fill="#fff" stroke="#1d2c5e" strokeWidth="2.5" />
      <path d="M25 15 17 27h6l-3 9 9-13h-6l3-8Z" fill="#e3350d" stroke="#1d2c5e" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
