import { useState } from 'react';
import { Link } from 'react-router';
import { useSession } from '../../app/session-context';
import type { Product } from '../../db/schema';
import { toCsv } from '../../domain/csv';
import { formatStock } from '../../domain/stock';
import { jakartaDateKey, nowIso } from '../../domain/time';
import { downloadCsv } from '../laporan/download';
import { OpnameSheet, StockInSheet } from './StockSheets';
import { STOCK_STATUS_LABELS, STOCK_TONE, useStockRows } from './useStock';

type Action = { kind: 'in' | 'opname'; product: Product; onHand: number };

/** Products that track stock: what is left, stok masuk, and (owner) stok opname. */
export function StockPage() {
  const { store, isOwner } = useSession();
  const rows = useStockRows(store.id);
  const [action, setAction] = useState<Action | null>(null);
  if (!rows) return null;

  const exportCsv = () =>
    downloadCsv(
      `reqap-stok-${jakartaDateKey(nowIso())}.csv`,
      toCsv(
        ['Produk', 'Stok', 'Batas menipis', 'Status'],
        rows.map((r) => [
          r.product.name,
          r.onHand,
          r.product.lowStockThreshold,
          STOCK_STATUS_LABELS[r.status],
        ]),
      ),
    );

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold">
          Stok{' '}
          {rows.length > 0 && (
            <span className="text-sm font-normal text-slate-500 tabular-nums">({rows.length})</span>
          )}
        </h1>
        {isOwner && rows.length > 0 && (
          <button
            type="button"
            onClick={exportCsv}
            className="h-9 cursor-pointer rounded-full bg-white px-3.5 text-xs font-semibold text-slate-800 ring-1 ring-slate-300 transition-colors select-none hover:bg-slate-50 active:bg-slate-100 sm:text-sm"
          >
            Ekspor CSV stok
          </button>
        )}
      </div>

      {rows.length > 0 && (
        <p className="text-xs text-slate-500">
          {isOwner
            ? 'Ketuk + Stok masuk saat barang datang, atau Opname untuk hitung ulang stok fisik.'
            : 'Ketuk + Stok masuk saat barang datang. Hitung ulang stok (Opname) dilakukan oleh pemilik.'}
        </p>
      )}

      {rows.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600 ring-1 ring-slate-200/80">
          Belum ada produk yang dilacak stoknya. Pemilik bisa menyalakan &quot;Lacak stok&quot; di
          halaman Produk, misalnya untuk frozen food atau barang kemasan.
        </p>
      ) : (
        <ul
          aria-label="Daftar stok"
          className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80"
        >
          {rows.map(({ product, onHand, status }) => (
            <li
              key={product.id}
              className="flex flex-wrap items-center gap-2 px-3 py-2 sm:flex-nowrap"
            >
              <Link
                to={`/stok/${product.id}`}
                className="flex min-h-10 min-w-0 flex-1 flex-col justify-center"
              >
                <span className="truncate text-sm font-semibold text-slate-900">
                  {product.name}
                </span>
                <span className="text-xs text-slate-500">Lihat riwayat</span>
              </Link>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${STOCK_TONE[status]}`}
              >
                {formatStock(onHand, product.lowStockThreshold)}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label={`Stok masuk ${product.name}`}
                  onClick={() => setAction({ kind: 'in', product, onHand })}
                  className="h-10 cursor-pointer rounded-full bg-brand-50 px-3 text-xs font-semibold text-brand-800 ring-1 ring-brand-200 transition-colors select-none hover:bg-brand-100 active:bg-brand-100"
                >
                  + Stok masuk
                </button>
                {isOwner && (
                  <button
                    type="button"
                    aria-label={`Opname ${product.name}`}
                    onClick={() => setAction({ kind: 'opname', product, onHand })}
                    className="h-10 cursor-pointer rounded-full bg-white px-3 text-xs font-semibold text-slate-700 ring-1 ring-slate-300 transition-colors select-none hover:bg-slate-50 active:bg-slate-100"
                  >
                    Opname
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {action?.kind === 'in' && (
        <StockInSheet product={action.product} onClose={() => setAction(null)} />
      )}
      {action?.kind === 'opname' && (
        <OpnameSheet
          product={action.product}
          onHand={action.onHand}
          onClose={() => setAction(null)}
        />
      )}
    </main>
  );
}
