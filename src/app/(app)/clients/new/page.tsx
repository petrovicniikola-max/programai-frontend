'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { getDevicesNewGrowth } from '@/lib/api';
import { useTexts } from '@/lib/use-texts';

const FALLBACK_LATEST = '2030-12';

function belgradeMonthKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Belgrade',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  return `${year}-${month}`;
}

function parseMonthKey(key: string): { year: number; month: number } | null {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(key);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]) };
}

function toMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

function clampMonthKey(key: string, earliest: string, latest: string): string {
  if (key < earliest) return earliest;
  if (key > latest) return latest;
  return key;
}

function monthName(month: number): string {
  const label = new Date(Date.UTC(2000, month - 1, 1)).toLocaleDateString('sr-Latn', {
    month: 'long',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('sr-Latn', { timeZone: 'Europe/Belgrade' });
}

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('sr-Latn', { timeZone: 'Europe/Belgrade' });
}

const selectClass =
  'rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100';

export default function NewClientsPage() {
  const txt = useTexts();
  const [monthFilter, setMonthFilter] = useState(() => belgradeMonthKey());

  const growth = useQuery({
    queryKey: ['devices-new-growth', monthFilter],
    queryFn: () => getDevicesNewGrowth(monthFilter),
  });

  const data = growth.data;
  const devices = data?.devices ?? [];
  const churned = data?.churnedCompanies ?? [];
  const earliestMonth = data?.earliestMonth ?? monthFilter;
  const latestMonth = data?.latestMonth ?? FALLBACK_LATEST;

  // Keep selection inside API bounds once they arrive (first CRM datum → 2030-12).
  useEffect(() => {
    if (!data?.earliestMonth || !data?.latestMonth) return;
    setMonthFilter((prev) => clampMonthKey(prev, data.earliestMonth, data.latestMonth));
  }, [data?.earliestMonth, data?.latestMonth]);

  const selected = parseMonthKey(monthFilter) ?? parseMonthKey(belgradeMonthKey())!;

  const yearOptions = useMemo(() => {
    const from = parseMonthKey(earliestMonth)?.year ?? selected.year;
    const to = parseMonthKey(latestMonth)?.year ?? 2030;
    const years: number[] = [];
    for (let y = from; y <= to; y++) years.push(y);
    return years;
  }, [earliestMonth, latestMonth, selected.year]);

  const monthOptions = useMemo(() => {
    const earliest = parseMonthKey(earliestMonth);
    const latest = parseMonthKey(latestMonth);
    const months: number[] = [];
    for (let m = 1; m <= 12; m++) {
      const key = toMonthKey(selected.year, m);
      if (earliest && key < toMonthKey(earliest.year, earliest.month)) continue;
      if (latest && key > toMonthKey(latest.year, latest.month)) continue;
      months.push(m);
    }
    return months.length > 0 ? months : [selected.month];
  }, [earliestMonth, latestMonth, selected.year, selected.month]);

  function setYear(year: number) {
    const next = clampMonthKey(toMonthKey(year, selected.month), earliestMonth, latestMonth);
    setMonthFilter(next);
  }

  function setMonth(month: number) {
    const next = clampMonthKey(toMonthKey(selected.year, month), earliestMonth, latestMonth);
    setMonthFilter(next);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div>
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
          {txt('newClients.title')}
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {txt('newClients.description')}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-start gap-6">
        <div className="flex h-40 w-40 flex-col justify-between rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
          <p className="text-xs font-medium leading-snug text-zinc-600 dark:text-zinc-400">
            {txt('newClients.card.title')}
          </p>
          <p className="text-4xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
            {growth.isLoading ? '…' : (data?.newDevicesCount ?? 0)}
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {txt('newClients.card.companies').replace(
              '{count}',
              String(growth.isLoading ? '…' : (data?.newCompaniesCount ?? 0)),
            )}
          </p>
        </div>

        <div className="flex h-40 w-40 flex-col justify-between rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
          <p className="text-xs font-medium leading-snug text-zinc-600 dark:text-zinc-400">
            {txt('newClients.churn.card.title')}
          </p>
          <p className="text-4xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
            {growth.isLoading ? '…' : (data?.churnedCompaniesCount ?? 0)}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {txt('newClients.churn.card.hint')}
          </p>
        </div>
      </div>

      <section className="mt-6">
        <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          {txt('newClients.months')}
        </h2>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1 block text-xs text-zinc-500 dark:text-zinc-400">
              {txt('newClients.month')}
            </span>
            <select
              className={selectClass}
              value={selected.month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {monthName(m)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-zinc-500 dark:text-zinc-400">
              {txt('newClients.year')}
            </span>
            <select
              className={selectClass}
              value={selected.year}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          {txt('newClients.list.title')}
        </h2>

        {growth.isLoading && (
          <p className="mt-3 text-sm text-zinc-500">{txt('newClients.loading')}</p>
        )}
        {growth.isError && (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{txt('newClients.error')}</p>
        )}

        {!growth.isLoading && !growth.isError && (
          <div className="mt-3 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-700">
            <table className="min-w-full divide-y divide-zinc-200 text-sm dark:divide-zinc-700">
              <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">
                    {txt('newClients.th.serial')}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">
                    {txt('newClients.th.name')}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">
                    {txt('newClients.th.company')}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">
                    {txt('newClients.th.companyKind')}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">
                    {txt('newClients.th.distributor')}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">
                    {txt('newClients.th.status')}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">
                    {txt('newClients.th.tableDate')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
                {devices.map((d) => (
                  <tr key={d.id} className="bg-white dark:bg-zinc-800/40">
                    <td className="px-4 py-2 text-zinc-900 dark:text-zinc-50">
                      <Link
                        href={`/devices/${d.id}`}
                        className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        {d.serialNo || '—'}
                      </Link>
                    </td>
                    <td className="px-4 py-2 text-zinc-600 dark:text-zinc-400">{d.name ?? '—'}</td>
                    <td className="px-4 py-2 text-zinc-600 dark:text-zinc-400">
                      {d.companyName ?? '—'}
                    </td>
                    <td className="px-4 py-2">
                      {d.companyName ? (
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${
                            d.isNewCompany
                              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-100'
                              : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200'
                          }`}
                        >
                          {d.isNewCompany
                            ? txt('newClients.badge.new')
                            : txt('newClients.badge.existing')}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-2 text-zinc-600 dark:text-zinc-400">
                      {d.distributorName ?? '—'}
                    </td>
                    <td className="px-4 py-2 text-zinc-600 dark:text-zinc-400">{d.status}</td>
                    <td className="px-4 py-2 text-zinc-600 dark:text-zinc-400">
                      {fmtDateTime(d.tableDate || d.createdAt)}
                    </td>
                  </tr>
                ))}
                {devices.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-3 text-center text-sm text-zinc-500">
                      {txt('newClients.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          {txt('newClients.churn.list.title')}
        </h2>

        {!growth.isLoading && !growth.isError && (
          <div className="mt-3 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-700">
            <table className="min-w-full divide-y divide-zinc-200 text-sm dark:divide-zinc-700">
              <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">
                    {txt('newClients.th.company')}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">
                    {txt('newClients.th.lastValidTo')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
                {churned.map((c) => (
                  <tr key={c.id} className="bg-white dark:bg-zinc-800/40">
                    <td className="px-4 py-2 text-zinc-900 dark:text-zinc-50">{c.name}</td>
                    <td className="px-4 py-2 text-zinc-600 dark:text-zinc-400">
                      {fmtDate(c.lastValidTo)}
                    </td>
                  </tr>
                ))}
                {churned.length === 0 && (
                  <tr>
                    <td colSpan={2} className="px-4 py-3 text-center text-sm text-zinc-500">
                      {txt('newClients.churn.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
