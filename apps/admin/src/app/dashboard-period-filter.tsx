"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { DashboardRangeDays } from "@/lib/insforge-orders";

interface DashboardPeriodFilterProps {
  days: DashboardRangeDays;
  ranges: Array<{ days: DashboardRangeDays; label: string }>;
  label: string;
  applyLabel: string;
  updatingLabel: string;
}

export function DashboardPeriodFilter({
  days,
  ranges,
  label,
  applyLabel,
  updatingLabel,
}: DashboardPeriodFilterProps) {
  const router = useRouter();
  const [selectedDays, setSelectedDays] = useState<DashboardRangeDays>(days);
  const [pending, startTransition] = useTransition();

  if (ranges.length === 1) {
    return (
      <p className="text-body-sm text-on-surface-variant">
        {label}: <span className="font-semibold text-on-surface">{ranges[0]?.label}</span>
      </p>
    );
  }

  function applyPeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(() => router.push(`/?range=${selectedDays}`));
  }

  return (
    <form onSubmit={applyPeriod} className="flex flex-wrap items-end gap-3">
      <label htmlFor="dashboard-period" className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
        {label}
        <select
          id="dashboard-period"
          value={selectedDays}
          onChange={(event) => setSelectedDays(Number(event.target.value) as DashboardRangeDays)}
          disabled={pending}
          className="min-h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {ranges.map((range) => (
            <option key={range.days} value={range.days}>{range.label}</option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        disabled={pending || selectedDays === days}
        aria-busy={pending}
        className="min-h-10 rounded-lg bg-primary px-4 text-body-md font-semibold text-on-primary transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span aria-live="polite">{pending ? updatingLabel : applyLabel}</span>
      </button>
    </form>
  );
}
