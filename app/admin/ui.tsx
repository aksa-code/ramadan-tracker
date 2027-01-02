export function Badge({
  children,
  nada,
}: {
  children: React.ReactNode;
  nada: "ok" | "muted" | "danger" | "amber";
}) {
  const kelas = {
    ok: "bg-partial text-[#0B3B24]",
    muted: "bg-missed text-muted",
    danger: "bg-danger-soft text-danger",
    amber: "bg-amber-soft text-ink",
  }[nada];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[12px] font-semibold ${kelas}`}
    >
      {children}
    </span>
  );
}

export function KartuKosong({ pesan }: { pesan: string }) {
  return (
    <p className="rounded-row border border-dashed border-line bg-bg px-4 py-5 text-[13px] text-muted">
      {pesan}
    </p>
  );
}

export function KepalaHalaman({
  judul,
  keterangan,
}: {
  judul: string;
  keterangan: string;
}) {
  return (
    <header className="rounded-card bg-card p-5 shadow-card lg:p-6">
      <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em]">
        {judul}
      </h1>
      <p className="mt-1 text-[13px] text-muted">{keterangan}</p>
    </header>
  );
}

export function Bagian({
  judul,
  keterangan,
  children,
}: {
  judul: string;
  keterangan?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-card bg-card p-5 shadow-card lg:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-extrabold tracking-[-0.01em]">
          {judul}
        </h2>
        {keterangan && (
          <span className="text-[12px] text-muted">{keterangan}</span>
        )}
      </div>
      <div className="mt-4 space-y-2">{children}</div>
    </section>
  );
}
