"use client";

import { useActionState } from "react";
import { moderasiMasukan, type HasilModerasi } from "./actions";

export default function TombolModerasi({ id }: { id: string }) {
  const [hasil, formAction, pending] = useActionState(
    (_sebelumnya: HasilModerasi | null, formData: FormData) =>
      moderasiMasukan(formData),
    null
  );

  return (
    <form action={formAction} className="mt-3">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          name="status"
          value="disetujui"
          disabled={pending}
          className="tekan inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-4 text-[13px] font-bold text-white hover:bg-primary-dark disabled:opacity-60"
        >
          Setujui
        </button>
        <button
          type="submit"
          name="status"
          value="ditolak"
          disabled={pending}
          className="tekan inline-flex min-h-11 items-center justify-center rounded-full border border-control bg-card px-4 text-[13px] font-semibold text-ink hover:bg-bg disabled:opacity-60"
        >
          Tolak
        </button>
        {pending && (
          <span role="status" className="text-[12px] text-muted">
            Menyimpan...
          </span>
        )}
        {hasil && !hasil.ok && (
          <span role="alert" className="text-[12px] font-semibold text-danger">
            {hasil.pesan}
          </span>
        )}
      </div>
    </form>
  );
}
