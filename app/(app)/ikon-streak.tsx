import { tingkatStreak } from "@/lib/tanggal";

export const JALUR_API =
  "M10.8 2.2c.3 2.1-.6 3.5-1.8 4.7-1.1 1-1.9 2-1.9 3.6a3.9 3.9 0 0 0 7.8 0c0-2.1-1.2-3.9-2.4-5.3-.5-.6-1.1-1.5-1.7-3Z";
export const JALUR_BINTANG = "M0 0l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z";
export const JALUR_BINTANG_KECIL =
  "M0 0l.65 1.6 1.6.65-1.6.65-.65 1.6-.65-1.6-1.6-.65 1.6-.65Z";

export default function IkonStreak({
  streak,
  className,
}: {
  streak: number;
  className?: string;
}) {
  const tingkat = tingkatStreak(streak);

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      {tingkat === 0 ? (
        <path
          d={JALUR_API}
          transform="translate(1.5 3)"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ) : (
        <>
          {tingkat >= 2 && (
            <path
              d={JALUR_API}
              transform="translate(-0.5 4.5) scale(0.6)"
              fill="currentColor"
              fillOpacity="0.55"
            />
          )}
          {tingkat >= 3 && (
            <path
              d={JALUR_API}
              transform="translate(12 6.5) scale(0.5)"
              fill="currentColor"
              fillOpacity="0.75"
            />
          )}
          <path d={JALUR_API} transform="translate(1.5 3)" fill="currentColor" />
          {tingkat >= 4 && (
            <path
              d={JALUR_BINTANG}
              transform="translate(18.6 1.8)"
              fill="currentColor"
            />
          )}
          {tingkat >= 5 && (
            <path
              d={JALUR_BINTANG_KECIL}
              transform="translate(4.5 0.8)"
              fill="currentColor"
            />
          )}
        </>
      )}
    </svg>
  );
}
