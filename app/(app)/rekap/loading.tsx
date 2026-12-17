export default function Loading() {
  return (
    <div role="status" aria-live="polite" aria-label="Memuat rekap">
      <div className="h-40 rounded-b-[32px] bg-primary-dark" />
      <div className="space-y-4 px-5 pt-4">
        <p className="text-center text-[12px] text-muted">Memuat rekap...</p>
        <div className="h-56 rounded-card bg-card shadow-card" />
        <div className="h-64 rounded-card bg-card shadow-card" />
      </div>
    </div>
  );
}
