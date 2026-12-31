type Props = {
  onDark?: boolean;
};

export default function KeteranganPremium({ onDark = false }: Props) {
  return (
    <p
      className={`text-[12px] leading-relaxed ${
        onDark ? "text-muted-on-dark" : "text-muted"
      }`}
    >
      Masa berlaku: Akses Premium berlaku untuk Ramadan 2027, ditambah masa
      arsip 30 hari setelah Idul Fitri. Unduh laporan PDF-mu sebelum masa arsip
      berakhir.
    </p>
  );
}
