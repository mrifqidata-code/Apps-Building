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
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="flex-1 text-xl font-bold">Produk</h1>
        <Button onClick={() => setEditingCategory('new')}>+ Kategori</Button>
        <Button variant="primary" onClick={() => navigate('/produk/baru')}>
          + Produk
        </Button>
      </div>

      <div className="relative">
        <input
          type="search"
          aria-label="Cari produk"
          placeholder="Cari produk…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${inputClass} ${search ? 'pr-12' : ''}`}
        />
        {search && (
          <button
            type="button"
            aria-label="Hapus pencarian produk"
            onClick={() => setSearch('')}
            className="absolute top-0 right-0 flex size-12 cursor-pointer items-center justify-center rounded-r-xl text-xl text-slate-500 transition-colors hover:text-slate-800"
          >
            ×
          </button>
        )}
      </div>

      {normalizedSearch && sections.length === 0 && (
        <p className="rounded-xl bg-white p-6 text-center text-slate-500 ring-1 ring-slate-200">
          Tidak ada produk yang cocok dengan “{search.trim()}”.
        </p>
      )}

      {sections.map(({ category, title, products }) => (
        <section key={category?.id ?? 'none'} aria-label={title} className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <h2 className="flex-1 text-lg font-semibold">{title}</h2>
            {category && (
              <Button variant="ghost" onClick={() => setEditingCategory(category)}>
                Ubah
              </Button>
            )}
          </div>
          {products.length === 0 && <p className="text-sm text-slate-500">Belum ada produk.</p>}
          <ul className="flex flex-col gap-2">
            {products.map((p) => (
              <li key={p.id}>
                <Link
                  to={`/produk/${p.id}`}
                  className="flex min-h-14 items-center gap-3 rounded-xl bg-white px-4 py-2 ring-1 ring-slate-200 active:bg-slate-50"
                >
                  <span className="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold">{p.name}</span>
                    {!p.active && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-sm text-slate-600">
                        Nonaktif
                      </span>
                    )}
                    {isThinMargin(p.price, p.cost) && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-sm text-amber-900">
                        Margin tipis
                      </span>
                    )}
                    {p.trackStock && stock && (
                      <span
                        className={`rounded px-2 py-0.5 text-sm tabular-nums ${
                          STOCK_TONE[stockStatus(stock.get(p.id) ?? 0, p.lowStockThreshold)]
                        }`}
                      >
                        {formatStock(stock.get(p.id) ?? 0, p.lowStockThreshold)}
                      </span>
                    )}
                  </span>
                  <span className="tabular-nums">{formatRupiah(p.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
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
