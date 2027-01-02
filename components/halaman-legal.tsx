import Link from "next/link";
import TautanLegal from "@/components/tautan-legal";

const INSTAGRAM = "danady_aksaa";

export default function HalamanLegal({
  judul,
  diperbarui,
  children,
}: {
  judul: string;
  diperbarui: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-[760px] px-5 py-8 md:px-8 lg:py-12">
      <header className="rounded-card bg-primary-dark px-5 pb-8 pt-6 text-white lg:rounded-[28px] lg:px-8">
        <Link
          href="/login"
          className="tekan inline-flex min-h-11 items-center text-[13px] font-semibold text-muted-on-dark underline decoration-muted-on-dark/40 underline-offset-4 hover:text-white"
        >
          Kembali ke halaman masuk
        </Link>
        <h1 className="mt-3 text-[28px] font-extrabold leading-tight tracking-[-0.02em] lg:text-[32px]">
          {judul}
        </h1>
        <p className="mt-1 text-[13px] text-muted-on-dark">{diperbarui}</p>
      </header>

      <article className="mt-4 rounded-card bg-card p-5 text-[14px] leading-relaxed text-ink shadow-card [&_h2]:mb-2 [&_h2]:text-[17px] [&_h2]:font-extrabold [&_h2]:leading-snug [&_h2]:tracking-[-0.01em] [&_p+p]:mt-2 [&_section+_section]:mt-6 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 lg:p-8">
        {children}
      </article>

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-card bg-card px-5 py-4 shadow-card">
        <TautanLegal />
        <p className="text-[13px] text-muted">
          DM Instagram:{" "}
          <a
            href={`https://instagram.com/${INSTAGRAM}`}
            target="_blank"
            rel="noopener noreferrer"
            className="tekan inline-flex min-h-11 items-center font-semibold text-primary underline decoration-primary/30 underline-offset-4"
          >
            @{INSTAGRAM}
          </a>
        </p>
      </footer>
    </main>
  );
}
