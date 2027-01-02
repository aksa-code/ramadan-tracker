"use client";

import { useActionState } from "react";
import { masukAdmin, type HasilLoginAdmin } from "./actions";

export default function AdminLoginForm() {
  const [hasil, formAction, pending] = useActionState(
    (sebelumnya: HasilLoginAdmin | null, formData: FormData) =>
      masukAdmin(sebelumnya, formData),
    null
  );

  return (
    <form action={formAction} noValidate className="mt-4">
      <label
        htmlFor="admin-email"
        className="text-[13px] font-semibold text-muted"
      >
        Email admin
      </label>
      <input
        id="admin-email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        className="mt-2 min-h-12 w-full rounded-row border border-control bg-card px-3 text-[16px] text-ink"
      />

      <label
        htmlFor="admin-sandi"
        className="mt-4 block text-[13px] font-semibold text-muted"
      >
        Sandi admin
      </label>
      <input
        id="admin-sandi"
        name="sandi"
        type="password"
        autoComplete="current-password"
        required
        className="mt-2 min-h-12 w-full rounded-row border border-control bg-card px-3 text-[16px] text-ink"
      />

      <button
        type="submit"
        disabled={pending}
        className="tekan mt-5 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-primary px-5 text-[16px] font-bold text-white hover:bg-primary-dark disabled:opacity-60"
      >
        {pending ? "Memeriksa..." : "Masuk panel admin"}
      </button>

      {hasil && !hasil.ok && (
        <p role="alert" className="mt-3 text-[13px] font-semibold text-danger">
          {hasil.pesan}
        </p>
      )}
    </form>
  );
}
