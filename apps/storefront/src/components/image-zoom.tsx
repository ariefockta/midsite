"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

interface Props {
  src: string;
  alt: string;
  children?: React.ReactNode;
}

export function ImageZoom({ src, alt, children }: Props) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement>(null);
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistance = useRef<number | null>(null);

  const reset = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  const openZoom = useCallback(() => {
    setOpen(true);
    reset();
  }, [reset]);

  const closeZoom = useCallback(() => {
    setOpen(false);
    reset();
  }, [reset]);

  const zoomIn = useCallback(() => {
    setScale((s) => Math.min(s * 1.5, 5));
  }, []);

  const zoomOut = useCallback(() => {
    setScale((s) => Math.max(s / 1.5, 1));
  }, []);

  const handlePointerDown = useCallback((event: React.PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) {
      isDragging.current = true;
      dragStart.current = { x: event.clientX - position.x, y: event.clientY - position.y };
    }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      if (!a || !b) return;
      pinchDistance.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }, [position]);

  const handlePointerMove = useCallback((event: React.PointerEvent) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      if (!a || !b) return;
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistance.current) {
        const ratio = distance / pinchDistance.current;
        setScale((current) => Math.min(5, Math.max(1, current * ratio)));
      }
      pinchDistance.current = distance;
      return;
    }
    if (isDragging.current && scale > 1) {
      setPosition({ x: event.clientX - dragStart.current.x, y: event.clientY - dragStart.current.y });
    }
  }, [scale]);

  const handlePointerUp = useCallback((event: React.PointerEvent) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinchDistance.current = null;
    if (pointers.current.size === 0) isDragging.current = false;
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setScale((current) => Math.min(5, Math.max(1, current + (e.deltaY < 0 ? 0.25 : -0.25))));
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeZoom();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, closeZoom]);

  return (
    <>
      <button type="button" onClick={openZoom} className="block h-full w-full">
        {children}
      </button>

      {mounted && open && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-black/95 touch-none"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview gambar ${alt}`}
          onClick={(e) => { if (e.target === e.currentTarget) closeZoom(); }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onDoubleClick={() => setScale((current) => current > 1 ? 1 : 2)}
        >
          {/* Toolbar */}
          <div
            className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/95 px-3 py-2 shadow-2xl backdrop-blur-sm md:bottom-auto md:top-5 md:gap-3 md:px-4"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              onClick={zoomOut}
              disabled={scale <= 1}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-container transition-colors disabled:opacity-30"
              aria-label="Perkecil"
            >
              <span className="material-symbols-outlined text-on-surface">remove</span>
            </button>
            <span className="text-label-sm font-label text-on-surface min-w-[40px] text-center">{Math.round(scale * 100)}%</span>
            <button
              onClick={zoomIn}
              disabled={scale >= 5}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-container transition-colors disabled:opacity-30"
              aria-label="Perbesar"
            >
              <span className="material-symbols-outlined text-on-surface">add</span>
            </button>
            <div className="w-px h-6 bg-outline-variant/50 mx-1" />
            <button
              onClick={closeZoom}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-container transition-colors"
              aria-label="Tutup"
            >
              <span className="material-symbols-outlined text-on-surface">close</span>
            </button>
          </div>

          <img
            ref={imgRef}
            src={src}
            alt={alt}
            className="block max-h-[calc(100dvh-7rem)] max-w-[96vw] select-none object-contain"
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
              cursor: scale > 1 ? "grab" : "zoom-in",
              transition: isDragging.current ? "none" : "transform 120ms ease-out",
            }}
            draggable={false}
          />
        </div>
      , document.body)}
    </>
  );
}
