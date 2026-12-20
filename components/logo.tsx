export default function Logo({
  size = "md",
}: {
  size?: "sm" | "md";
}) {
  const kotak = size === "sm" ? "size-9 rounded-xl" : "size-12 rounded-2xl";
  const ikon = size === "sm" ? "size-5" : "size-7";

  return (
    <span
      className={`flex shrink-0 items-center justify-center bg-primary ${kotak}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className={`text-amber ${ikon}`}>
        <circle cx="12" cy="3.5" r="1.2" fill="currentColor" />
        <path
          d="M9 6.5h6l-1.2-1.8h-3.6L9 6.5Z"
          fill="currentColor"
        />
        <path
          d="M8 7.5h8l1.2 4.5-1.7 6.5H8.5L6.8 12 8 7.5Z"
          fill="currentColor"
        />
        <path
          d="M12 10.2c1.1 1.3 1.7 2.4 1.7 3.4a1.7 1.7 0 1 1-3.4 0c0-1 .6-2.1 1.7-3.4Z"
          fill="var(--color-primary)"
        />
        <rect x="8.5" y="19.5" width="7" height="1.5" rx="0.75" fill="currentColor" />
      </svg>
    </span>
  );
}
