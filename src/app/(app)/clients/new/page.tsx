'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { getDevicesNewGrowth } from '@/lib/api';
import { useTexts } from '@/lib/use-texts';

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

/** Past calendar months including the current Belgrade month (newest first). */
function pastMonthKeys(count = 24): string[] {
  const [y, m] = belgradeMonthKey().split('-').map(Number);
  const keys: string[] = [];
  for (let i = 0; i < count; i++) {
    let year = y;
    let month = m - i;
    while (month <= 0) {
      month += 12;
      year -= 1;
    }
    keys.push(`${year}-${String(month).padStart(2, '0')}`);
  }
  return keys;
}

function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  if (!year || !month) return key;
  const label = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('sr-Latn', {
    month: 'long',
    year: 'numeric',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('sr-Latn', { timeZone: 'Europe/Belgrade' });
}

export default function NewClientsPage() {
  const txt = useTexts();
  const monthTabs = useMemo(() => pastMonthKeys(24), []);
  const [monthFilter, setMonthFilter] = useState(() => monthTabs[0] ?? belgradeMonthKey());

  const growth = useQuery({
    queryKey: ['devices-new-growth', monthFilter],
    queryFn: () => getDevicesNewGrowth(monthFilter),
  });

  const data = growth.data;
  const devices = data?.devices ?? [];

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
      </div>

      <section className="mt-6">
        <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          {txt('newClients.months')}
        </h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {monthTabs.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setMonthFilter(key)}
              className={`rounded-lg border px-3 py-2 text-sm ${
                monthFilter === key
                  ? 'border-emerald-600 bg-emerald-50 font-medium text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100'
                  : 'border-zinc-200 dark:border-zinc-700'
              }`}
            >
              {monthLabel(key)}
            </button>
          ))}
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
                    {txt('newClients.th.distributor')}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">
                    {txt('newClients.th.status')}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">
                    {txt('newClients.th.createdAt')}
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
                    <td className="px-4 py-2 text-zinc-600 dark:text-zinc-400">
                      {d.distributorName ?? '—'}
                    </td>
                    <td className="px-4 py-2 text-zinc-600 dark:text-zinc-400">{d.status}</td>
                    <td className="px-4 py-2 text-zinc-600 dark:text-zinc-400">
                      {fmtDateTime(d.createdAt)}
                    </td>
                  </tr>
                ))}
                {devices.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-3 text-center text-sm text-zinc-500">
                      {txt('newClients.empty')}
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
