export default function Loading() {
  return (
    <div role="status" aria-live="polite" aria-label="Memuat status akses">
      <div className="h-36 rounded-b-[32px] bg-primary-dark" />
      <div className="space-y-4 px-5 pt-4">
        <p className="text-center text-[12px] text-muted">
          Memuat status akses...
        </p>
        <div className="h-36 rounded-card bg-card shadow-card" />
        <div className="h-56 rounded-card bg-card shadow-card" />
      </div>
    </div>
  );
}
