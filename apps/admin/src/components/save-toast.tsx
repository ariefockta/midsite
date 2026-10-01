"use client";

import { useEffect, useState, useRef } from "react";

export function SaveToast() {
  const [show, setShow] = useState(false);
  const didRun = useRef(false);

  useEffect(() => {
    if (didRun.current) return;
    didRun.current = true;

    const url = new URL(window.location.href);
    if (url.searchParams.get("saved") === "1") {
      setShow(true);
      // Clean URL immediately
      url.searchParams.delete("saved");
      window.history.replaceState({}, "", url.pathname);
      // Auto-dismiss after 2.5s
      setTimeout(() => setShow(false), 2500);
    }
  }, []);

  if (!show) return null;

  return (
    <div
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-tertiary-container text-on-tertiary-container px-5 py-2.5 rounded-full text-body-md font-semibold flex items-center gap-2 shadow-lg transition-opacity duration-300"
      onClick={() => setShow(false)}
    >
      <span className="material-symbols-outlined text-[18px]">check_circle</span>
      Berhasil disimpan
    </div>
  );
}
