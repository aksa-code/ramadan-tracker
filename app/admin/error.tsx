"use client";

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-5 py-10 md:px-8 lg:px-12">
      <h1 className="text-[22px] font-extrabold tracking-[-0.02em]">
        Data admin belum termuat
      </h1>
      <p className="mt-2 text-[15px] text-muted">
        Periksa koneksi dan pastikan tabel log sudah dibuat, lalu coba lagi.
      </p>
      <button
        type="button"
        onClick={reset}
        className="tekan mt-5 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-5 text-[15px] font-bold text-white hover:bg-primary-dark"
      >
        Coba lagi
      </button>
    </main>
  );
}
