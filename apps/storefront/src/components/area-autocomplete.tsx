"use client";

import { useState, useEffect, useRef } from "react";

interface Area {
  id: string;
  name: string;
  postalCode: string;
}

interface Props {
  onSelect: (area: Area) => void;
  placeholder?: string;
  className?: string;
}

// ponytail: debounce 400ms, max 10 results from Biteship /v1/maps/areas
export function AreaAutocomplete({ onSelect, placeholder = "Ketik kelurahan atau kecamatan...", className = "" }: Props) {
  const [query, setQuery] = useState("");
  const [areas, setAreas] = useState<Area[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (query.length < 3) { setAreas([]); return; }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/areas?input=${encodeURIComponent(query)}`);
        const data = await res.json();
        setAreas(data.areas ?? []);
        setOpen(true);
      } catch { setAreas([]); }
      setLoading(false);
    }, 400);
    return () => clearTimeout(timerRef.current);
  }, [query]);

  function handleSelect(area: Area) {
    setQuery(area.name);
    setOpen(false);
    onSelect(area);
  }

  return (
    <div className={`relative ${className}`}>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => areas.length > 0 && setOpen(true)}
        placeholder={placeholder}
        className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary transition-all"
      />
      {loading && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      {open && areas.length > 0 && (
        <ul className="absolute z-50 w-full mt-1 bg-surface-container-lowest border border-outline-variant/30 rounded-xl shadow-lg max-h-48 overflow-y-auto">
          {areas.map((area) => (
            <li key={area.id}>
              <button
                type="button"
                onClick={() => handleSelect(area)}
                className="w-full text-left px-4 py-2.5 hover:bg-surface-container transition-colors text-body-sm"
              >
                <span className="text-on-surface">{area.name}</span>
                {area.postalCode && (
                  <span className="ml-2 text-on-surface-variant font-mono text-label-sm">{area.postalCode}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
