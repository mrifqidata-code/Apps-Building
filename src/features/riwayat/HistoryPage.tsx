import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link } from 'react-router';
import { useSession } from '../../app/session-context';
import { db } from '../../db/db';
import { formatRupiah } from '../../domain/money';
import { addDays, formatDayLong, formatDayShort } from '../../domain/period';
import { PAYMENT_LABELS } from '../../domain/receipt-text';
import { jakartaDateKey, jakartaDayRange, jakartaParts, nowIso } from '../../domain/time';
import { inputClass } from '../../ui/kit';

const STATUS_LABEL = { paid: null, void: 'Dibatalkan', refunded: 'Direfund' } as const;
const MAX_SEARCH_RESULTS = 50;

/** Sales history on this store (WIB day), with date navigation and receipt number search. */
export function HistoryPage() {
  const { store } = useSession();
  const today = jakartaDateKey(nowIso());
  const [dateKey, setDateKey] = useState(today);
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const isToday = dateKey === today;

  const transactions = useLiveQuery(async () => {
    if (normalizedQuery) {
      const matched = await db.transactions
        .where('storeId')
        .equals(store.id)
        .filter((t) => t.receiptNo.toLowerCase().includes(normalizedQuery))
        .sortBy('createdAt');
      return matched.reverse().slice(0, MAX_SEARCH_RESULTS);
    }
    return db.transactions
      .where('createdAt')
      .between(...jakartaDayRange(dateKey), true, false)
      .filter((t) => t.storeId === store.id)
      .reverse()
      .toArray();
  }, [store.id, dateKey, normalizedQuery]);

  const paid = transactions?.filter((t) => t.status === 'paid') ?? [];
  const total = paid.reduce((sum, t) => sum + t.total, 0);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-3 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold">
          {normalizedQuery ? 'Hasil pencarian struk' : isToday ? 'Riwayat hari ini' : 'Riwayat'}
        </h1>
        {!normalizedQuery && !isToday && (
          <button
            type="button"
            onClick={() => setDateKey(today)}
            className="h-9 cursor-pointer rounded-full bg-brand-50 px-3 text-xs font-semibold text-brand-800 transition-colors hover:bg-brand-100"
          >
            Hari ini
          </button>
        )}
      </div>

      <div className="relative">
        <input
          type="search"
          aria-label="Cari nomor struk"
          placeholder="Cari no. struk di semua tanggal…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={`${inputClass} min-h-10 rounded-full bg-slate-100/90 text-sm ring-slate-200/70 focus:bg-white ${query ? 'pr-10' : ''}`}
        />
        {query && (
          <button
            type="button"
            aria-label="Hapus pencarian struk"
            onClick={() => setQuery('')}
            className="absolute top-0 right-0 flex size-10 cursor-pointer items-center justify-center rounded-r-full text-lg text-slate-500 transition-colors hover:text-slate-800"
          >
            ×
          </button>
        )}
      </div>

      {!normalizedQuery && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Hari sebelumnya"
            onClick={() => setDateKey(addDays(dateKey, -1))}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-lg ring-1 ring-slate-200 transition-colors hover:bg-slate-50 active:bg-slate-100"
          >
            ‹
          </button>
          <p className="flex-1 text-center text-sm font-semibold sm:text-base">
            {formatDayLong(dateKey)}
          </p>
          <button
            type="button"
            aria-label="Hari berikutnya"
            disabled={isToday}
            onClick={() => setDateKey(addDays(dateKey, 1))}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-lg ring-1 ring-slate-200 transition-colors hover:bg-slate-50 active:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-white"
          >
            ›
          </button>
        </div>
      )}

      <p className="text-sm text-slate-600 tabular-nums">
        {paid.length} transaksi · <strong>{formatRupiah(total)}</strong>
      </p>

      {transactions && transactions.length === 0 && (
        <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500 ring-1 ring-slate-200/70">
          {normalizedQuery
            ? `Struk “${query.trim()}” tidak ditemukan.`
            : isToday
              ? 'Belum ada transaksi hari ini.'
              : `Tidak ada transaksi pada ${formatDayLong(dateKey)}.`}
        </p>
      )}
      {transactions && transactions.length > 0 && (
        <ul
          className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80 md:grid md:grid-cols-2 md:divide-y-0"
          aria-label="Transaksi"
        >
          {transactions.map((t) => {
            const { hour, minute } = jakartaParts(t.createdAt);
            const timeText = `${String(hour).padStart(2, '0')}.${String(minute).padStart(2, '0')}`;
            return (
              <li key={t.id} className="md:border-b md:border-slate-100 md:odd:border-r">
                <Link
                  to={`/struk/${t.id}`}
                  className="flex min-h-12 items-center gap-2.5 px-3 py-2 transition-colors hover:bg-brand-50/40 active:bg-slate-50"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {t.receiptNo}
                    </span>
                    <span className="text-xs text-slate-600">
                      {normalizedQuery ? `${formatDayShort(jakartaDateKey(t.createdAt))}, ` : ''}
                      {timeText} · {PAYMENT_LABELS[t.paymentMethod]}
                      {STATUS_LABEL[t.status] && (
                        <span className="text-red-700"> · {STATUS_LABEL[t.status]}</span>
                      )}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-brand-800 tabular-nums">
                    {formatRupiah(t.total)}
                  </span>
                  <svg
                    aria-hidden
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="size-4 shrink-0 text-slate-300"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
