"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-white font-semibold"
    >
      <span className="material-symbols-outlined text-[18px]">print</span>
      Print
    </button>
  );
}
