export default function Loading() {
  return (
    <div role="status" aria-live="polite" aria-label="Memuat catatan hari ini">
      <div className="h-64 rounded-b-[32px] bg-primary-dark" />
      <div className="space-y-4 px-5 pt-4">
        <p className="text-center text-[12px] text-muted">
          Memuat catatan...
        </p>
        <div className="h-28 rounded-card bg-card shadow-card" />
        <div className="h-44 rounded-card bg-card shadow-card" />
        <div className="h-24 rounded-card bg-card shadow-card" />
      </div>
    </div>
  );
}
