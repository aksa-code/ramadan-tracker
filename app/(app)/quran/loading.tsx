export default function Loading() {
  return (
    <div className="px-5 pt-4 lg:pt-6">
      <div
        role="status"
        aria-live="polite"
        className="rounded-card bg-card p-5 shadow-card"
      >
        <p className="text-[14px] font-semibold text-muted">
          Memuat Al-Quran...
        </p>
      </div>
    </div>
  );
}
