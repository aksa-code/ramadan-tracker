"use client";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="px-5 py-10">
      <h1 className="text-[22px] font-extrabold tracking-[-0.02em]">
        Catatan belum termuat
      </h1>
      <p className="mt-2 text-[15px] text-muted">
        Periksa koneksi, lalu coba lagi.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-5 text-[15px] font-bold text-white transition-colors hover:bg-primary-dark"
      >
        Coba lagi
      </button>
    </div>
  );
}
