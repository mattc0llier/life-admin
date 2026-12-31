type ArrowDirection = "right" | "up" | "down" | "out";

export function Arrow({ direction = "right" }: { direction?: ArrowDirection }) {
  const angle = { right: 0, up: -90, down: 90, out: -45 }[direction];

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12h18m-7-7 7 7-7 7" transform={`rotate(${angle} 12 12)`} />
    </svg>
  );
}
