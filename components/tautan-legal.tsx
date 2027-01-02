import Link from "next/link";

const kelas =
  "tekan inline-flex min-h-11 items-center text-[13px] font-semibold text-primary underline decoration-primary/30 underline-offset-4";

export default function TautanLegal({
  className = "",
}: {
  className?: string;
}) {
  return (
    <nav
      aria-label="Informasi hukum"
      className={`flex flex-wrap items-center gap-x-4 ${className}`}
    >
      <Link href="/privasi" className={kelas}>
        Kebijakan Privasi
      </Link>
      <Link href="/ketentuan" className={kelas}>
        Ketentuan Layanan
      </Link>
    </nav>
  );
}
