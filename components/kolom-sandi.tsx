"use client";

import { useState } from "react";

export default function KolomSandi({
  id,
  name,
  autoComplete,
  value,
  onChange,
  invalid,
  describedBy,
  className,
}: {
  id: string;
  name: string;
  autoComplete: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
}) {
  const [lihat, setLihat] = useState(false);

  return (
    <div className={`relative ${className ?? ""}`}>
      <input
        id={id}
        name={name}
        type={lihat ? "text" : "password"}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        className="min-h-12 w-full rounded-row border border-control bg-card pl-3 pr-12 text-[16px] text-ink"
      />
      <button
        type="button"
        onClick={() => setLihat((v) => !v)}
        aria-label={lihat ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
        className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-bg hover:text-ink active:bg-line"
      >
        <IkonMata coret={lihat} />
      </button>
    </div>
  );
}

function IkonMata({ coret }: { coret: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="size-5 shrink-0"
    >
      <path
        d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
      {coret && (
        <path
          d="M4 4 20 20"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
