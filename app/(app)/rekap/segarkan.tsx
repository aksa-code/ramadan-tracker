"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const JEDA_MS = 30_000;

export default function Segarkan() {
  const router = useRouter();

  useEffect(() => {
    let sibuk = false;

    const segarkan = () => {
      if (sibuk || document.visibilityState !== "visible") return;
      sibuk = true;
      router.refresh();
      window.setTimeout(() => {
        sibuk = false;
      }, 1000);
    };

    const saatTerlihat = () => {
      if (document.visibilityState === "visible") segarkan();
    };

    const timer = window.setInterval(segarkan, JEDA_MS);
    document.addEventListener("visibilitychange", saatTerlihat);
    window.addEventListener("focus", segarkan);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", saatTerlihat);
      window.removeEventListener("focus", segarkan);
    };
  }, [router]);

  return null;
}
