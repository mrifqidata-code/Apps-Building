import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useSession } from '../../app/session-context';
import { ValidationError, deleteCategory, saveCategory } from '../../db/catalog-admin';
import { db } from '../../db/db';
import type { Category } from '../../db/schema';
import { formatRupiah } from '../../domain/money';
import { formatStock, isThinMargin, stockStatus } from '../../domain/stock';
import { nowIso } from '../../domain/time';
import { Button, ErrorText, Field, Sheet, inputClass } from '../../ui/kit';
import { errorMessage } from '../../ui/errors';
import { STOCK_TONE, useStockLevels } from '../stok/useStock';

export function ProductListPage() {
  const { store } = useSession();
  const navigate = useNavigate();
  const data = useLiveQuery(async () => {
    const [categories, products] = await Promise.all([
      db.categories
        .where({ storeId: store.id })
        .filter((c) => !c.deletedAt)
        .sortBy('sortOrder'),
      db.products
        .where({ storeId: store.id })
        .filter((p) => !p.deletedAt)
        .sortBy('sortOrder'),
    ]);
    return { categories, products };
  }, [store.id]);
  const [editingCategory, setEditingCategory] = useState<Category | 'new' | null>(null);
  const [search, setSearch] = useState('');
  const stock = useStockLevels(store.id);

  if (!data) return null;
  const normalizedSearch = search.trim().toLowerCase();
  const visibleProducts = normalizedSearch
    ? data.products.filter((p) => p.name.toLowerCase().includes(normalizedSearch))
    : data.products;
  const sections = [
    ...data.categories.map((c) => ({ category: c as Category | null, title: c.name })),
    { category: null, title: 'Tanpa kategori' },
  ]
    .map((s) => ({
      ...s,
      products: visibleProducts.filter((p) => p.categoryId === (s.category?.id ?? null)),
    }))
    .filter((s) =>
      normalizedSearch ? s.products.length > 0 : s.category || s.products.length > 0,
    );

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-3 p-3 sm:p-4">
      <div className="flex items-center gap-2">
        <h1 className="flex-1 text-lg font-bold">
          Produk{' '}
          <span className="text-sm font-normal text-slate-500 tabular-nums">
            ({data.products.length})
          </span>
        </h1>
        <button
          type="button"
          onClick={() => setEditingCategory('new')}
          className="h-9 cursor-pointer rounded-full bg-white px-3.5 text-xs font-semibold text-slate-800 ring-1 ring-slate-300 transition-colors select-none hover:bg-slate-50 active:bg-slate-100 sm:text-sm"
        >
          + Kategori
        </button>
        <button
          type="button"
          onClick={() => navigate('/produk/baru')}
          className="h-9 cursor-pointer rounded-full bg-brand-700 px-3.5 text-xs font-semibold text-white transition-colors select-none hover:bg-brand-800 active:bg-brand-800 sm:text-sm"
        >
          + Produk
        </button>
      </div>

      <div className="relative">
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          fill="currentColor"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
        >
          <path
            fillRule="evenodd"
            d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
            clipRule="evenodd"
          />
        </svg>
        <input
          type="search"
          aria-label="Cari produk"
          placeholder="Cari produk…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`h-10 w-full rounded-full bg-slate-100/90 pl-9.5 text-sm ring-1 ring-slate-200/70 outline-none select-text focus:bg-white focus:ring-2 focus:ring-brand-600 ${search ? 'pr-10' : 'pr-4'}`}
        />
        {search && (
          <button
            type="button"
            aria-label="Hapus pencarian produk"
            onClick={() => setSearch('')}
            className="absolute top-0 right-0 flex size-10 cursor-pointer items-center justify-center rounded-r-full text-lg text-slate-500 transition-colors hover:text-slate-800"
          >
            ×
          </button>
        )}
      </div>

      {normalizedSearch && sections.length === 0 && (
        <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500 ring-1 ring-slate-200/70">
          Tidak ada produk yang cocok dengan “{search.trim()}”.
        </p>
      )}

      {sections.map(({ category, title, products }) => (
        <section
          key={category?.id ?? 'none'}
          aria-label={title}
          className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/90 px-3 py-1.5">
            <h2 className="text-xs font-bold tracking-wide text-slate-600 uppercase">
              {title}{' '}
              <span className="font-normal text-slate-500 tabular-nums">({products.length})</span>
            </h2>
            {category && (
              <button
                type="button"
                onClick={() => setEditingCategory(category)}
                className="h-7 cursor-pointer rounded-lg px-2 text-xs font-semibold text-brand-800 transition-colors hover:bg-brand-50"
              >
                Ubah
              </button>
            )}
          </div>
          {products.length === 0 ? (
            <p className="px-3 py-3 text-xs text-slate-500">Belum ada produk.</p>
          ) : (
            <ul className="divide-y divide-slate-100 md:grid md:grid-cols-2 md:divide-y-0">
              {products.map((p) => (
                <li key={p.id} className="md:border-b md:border-slate-100 md:odd:border-r">
                  <Link
                    to={`/produk/${p.id}`}
                    className="flex min-h-11 items-center gap-2 px-3 py-1.5 text-sm transition-colors hover:bg-brand-50/40 active:bg-slate-50"
                  >
                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="truncate font-semibold text-slate-900">{p.name}</span>
                      {!p.active && (
                        <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          Nonaktif
                        </span>
                      )}
                      {isThinMargin(p.price, p.cost) && (
                        <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900">
                          Margin tipis
                        </span>
                      )}
                      {p.trackStock && stock && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                            STOCK_TONE[stockStatus(stock.get(p.id) ?? 0, p.lowStockThreshold)]
                          }`}
                        >
                          {formatStock(stock.get(p.id) ?? 0, p.lowStockThreshold)}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-bold text-brand-800 tabular-nums">
                      {formatRupiah(p.price)}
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
              ))}
            </ul>
          )}
        </section>
      ))}

      {editingCategory && (
        <CategorySheet
          storeId={store.id}
          category={editingCategory === 'new' ? null : editingCategory}
          onClose={() => setEditingCategory(null)}
        />
      )}
    </main>
  );
}

function CategorySheet({
  storeId,
  category,
  onClose,
}: {
  storeId: string;
  category: Category | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      onClose();
    } catch (e) {
      setError(e instanceof ValidationError ? e.message : errorMessage(e));
    }
  };

  return (
    <Sheet
      title={category ? 'Ubah kategori' : 'Kategori baru'}
      onClose={onClose}
      footer={
        confirmDelete && category ? (
          <div className="flex gap-3">
            <Button onClick={() => setConfirmDelete(false)}>Batal</Button>
            <Button
              variant="danger"
              className="flex-1"
              onClick={() => run(() => deleteCategory(db, category.id, nowIso()))}
            >
              Ya, hapus kategori
            </Button>
          </div>
        ) : (
          <div className="flex gap-3">
            {category && (
              <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                Hapus
              </Button>
            )}
            <Button
              variant="primary"
              className="flex-1"
              onClick={() =>
                run(() => saveCategory(db, storeId, { id: category?.id, name }, nowIso()))
              }
            >
              Simpan
            </Button>
          </div>
        )
      }
    >
      <div className="flex flex-col gap-3">
        <Field label="Nama kategori">
          <input
            className={inputClass}
            value={name}
            autoFocus
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        {confirmDelete && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            Produk di dalam kategori ini tidak ikut terhapus, hanya dipindah ke &quot;Tanpa
            kategori&quot;.
          </p>
        )}
        <ErrorText>{error}</ErrorText>
      </div>
    </Sheet>
  );
}
