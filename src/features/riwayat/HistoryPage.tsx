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
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">
          {normalizedQuery ? 'Hasil pencarian struk' : isToday ? 'Riwayat hari ini' : 'Riwayat'}
        </h1>
        {!normalizedQuery && !isToday && (
          <button
            type="button"
            onClick={() => setDateKey(today)}
            className="min-h-12 cursor-pointer rounded-xl px-3 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-50"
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
          className={`${inputClass} ${query ? 'pr-12' : ''}`}
        />
        {query && (
          <button
            type="button"
            aria-label="Hapus pencarian struk"
            onClick={() => setQuery('')}
            className="absolute top-0 right-0 flex size-12 cursor-pointer items-center justify-center rounded-r-xl text-xl text-slate-500 transition-colors hover:text-slate-800"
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
            className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-xl ring-1 ring-slate-300 transition-colors hover:bg-slate-50 active:bg-slate-100"
          >
            ‹
          </button>
          <p className="flex-1 text-center text-base font-semibold sm:text-lg">
            {formatDayLong(dateKey)}
          </p>
          <button
            type="button"
            aria-label="Hari berikutnya"
            disabled={isToday}
            onClick={() => setDateKey(addDays(dateKey, 1))}
            className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-xl ring-1 ring-slate-300 transition-colors hover:bg-slate-50 active:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-white"
          >
            ›
          </button>
        </div>
      )}

      <p className="text-slate-600 tabular-nums">
        {paid.length} transaksi · <strong>{formatRupiah(total)}</strong>
      </p>

      {transactions && transactions.length === 0 && (
        <p className="rounded-xl bg-white p-6 text-center text-slate-500 ring-1 ring-slate-200">
          {normalizedQuery
            ? `Struk “${query.trim()}” tidak ditemukan.`
            : isToday
              ? 'Belum ada transaksi hari ini.'
              : `Tidak ada transaksi pada ${formatDayLong(dateKey)}.`}
        </p>
      )}
      <ul className="flex flex-col gap-2" aria-label="Transaksi">
        {transactions?.map((t) => {
          const { hour, minute } = jakartaParts(t.createdAt);
          const timeText = `${String(hour).padStart(2, '0')}.${String(minute).padStart(2, '0')}`;
          return (
            <li key={t.id}>
              <Link
                to={`/struk/${t.id}`}
                className="flex min-h-16 items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200 transition-colors hover:bg-slate-50 active:bg-slate-100"
              >
                <span className="flex flex-1 flex-col">
                  <span className="font-semibold">{t.receiptNo}</span>
                  <span className="text-sm text-slate-600">
                    {normalizedQuery ? `${formatDayShort(jakartaDateKey(t.createdAt))}, ` : ''}
                    {timeText} · {PAYMENT_LABELS[t.paymentMethod]}
                    {STATUS_LABEL[t.status] && (
                      <span className="text-red-700"> · {STATUS_LABEL[t.status]}</span>
                    )}
                  </span>
                </span>
                <span className="font-bold tabular-nums">{formatRupiah(t.total)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
