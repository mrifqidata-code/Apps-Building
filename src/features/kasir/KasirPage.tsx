import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useSession } from '../../app/session-context';
import { variantGroupsOf } from '../../db/cart';
import type { Product } from '../../db/schema';
import { formatRupiah } from '../../domain/money';
import { formatStock, stockStatus } from '../../domain/stock';
import { useImageUrl } from '../../ui/images';
import { Money, Sheet, inputClass } from '../../ui/kit';
import { OpenShiftPanel } from '../kas/OpenShiftPanel';
import { useOpenShift } from '../kas/useShift';
import { STOCK_TONE, useStockLevels } from '../stok/useStock';
import { useCart, useCartCount } from './cart-context';
import { CartPanel } from './CartPanel';
import { useCatalog } from './useCatalog';
import { VariantSheet } from './VariantSheet';

const ALL = 'all';

export function KasirPage() {
  const { store, device } = useSession();
  const catalog = useCatalog(store.id);
  const shift = useOpenShift(device.id);
  const stock = useStockLevels(store.id);
  const { cart, dispatch, index, priced } = useCart();
  const navigate = useNavigate();
  const count = useCartCount();
  const [categoryId, setCategoryId] = useState<string>(ALL);
  const [search, setSearch] = useState('');
  const [choosing, setChoosing] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const normalizedSearch = search.trim().toLowerCase();

  const products = useMemo(() => {
    if (!catalog) return [];
    if (normalizedSearch) {
      return catalog.products.filter((p) => p.name.toLowerCase().includes(normalizedSearch));
    }
    if (categoryId === ALL) return catalog.products;
    return catalog.products.filter((p) => p.categoryId === categoryId);
  }, [catalog, categoryId, normalizedSearch]);

  const cartQtyByProduct = useMemo(() => {
    const qty = new Map<string, number>();
    for (const line of cart.lines) {
      qty.set(line.productId, (qty.get(line.productId) ?? 0) + line.qty);
    }
    return qty;
  }, [cart.lines]);

  if (!catalog || !index || shift === undefined) return null;
  if (shift === null) {
    return (
      <main className="p-4">
        <OpenShiftPanel />
      </main>
    );
  }

  const tabs = [{ id: ALL, name: 'Semua' }, ...catalog.categories];
  const tapProduct = (product: Product) => {
    if (variantGroupsOf(product.id, index).length > 0) setChoosing(product);
    else dispatch({ type: 'add', productId: product.id });
  };

  return (
    <main className="flex h-full min-h-0">
      <section className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-4 pb-28 lg:pb-4">
        <div className="relative shrink-0">
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            fill="currentColor"
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-slate-400"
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
            className={`${inputClass} pl-10 ${search ? 'pr-12' : ''}`}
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

        <nav
          aria-label="Kategori"
          className="no-scrollbar -mx-4 flex shrink-0 gap-2 overflow-x-auto px-4 pb-1"
        >
          {tabs.map((tab) => {
            const selected = !normalizedSearch && tab.id === categoryId;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setCategoryId(tab.id);
                  if (search) setSearch('');
                }}
                className={`min-h-12 shrink-0 cursor-pointer rounded-full px-5 text-base font-semibold transition-colors select-none ${
                  selected
                    ? 'bg-brand-700 text-white'
                    : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.name}
              </button>
            );
          })}
        </nav>

        {products.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-6 text-center text-slate-500">
            <p>
              {normalizedSearch
                ? `Tidak ada produk yang cocok dengan “${search.trim()}”.`
                : 'Belum ada produk di kategori ini.'}
            </p>
            {normalizedSearch && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="min-h-12 cursor-pointer rounded-xl px-4 font-semibold text-brand-800 hover:bg-brand-50"
              >
                Tampilkan semua produk
              </button>
            )}
          </div>
        ) : (
          <ul
            aria-label="Produk"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4"
          >
            {products.map((product) => (
              <li key={product.id} className="h-full">
                <ProductTile
                  product={product}
                  hasVariants={catalog.productsWithVariants.has(product.id)}
                  onHand={product.trackStock ? (stock?.get(product.id) ?? 0) : null}
                  inCartQty={cartQtyByProduct.get(product.id) ?? 0}
                  onTap={() => tapProduct(product)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Tablet/laptop: cart always visible on the right. */}
      <aside
        aria-label="Keranjang"
        className="hidden w-96 shrink-0 flex-col border-l border-slate-200 bg-white lg:flex"
      >
        <h2 className="border-b border-slate-100 px-4 py-3 text-lg font-bold">Keranjang</h2>
        <CartPanel />
      </aside>

      {/* Phone: summary bar at the bottom. */}
      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-slate-200 bg-white px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_12px_rgba(0,0,0,0.06)] lg:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex min-h-14 flex-1 cursor-pointer flex-col items-start justify-center rounded-xl bg-slate-100 px-4 text-left transition-colors select-none hover:bg-slate-200/70 active:bg-slate-200"
          >
            <span className="text-sm text-slate-600">{count} item · Lihat keranjang</span>
            {priced ? (
              <Money value={priced.totals.total} className="text-lg font-bold" />
            ) : (
              <span className="font-bold text-red-700">Periksa keranjang</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate('/bayar')}
            disabled={!priced}
            className="min-h-14 cursor-pointer rounded-xl bg-brand-700 px-6 text-lg font-bold text-white transition-colors select-none hover:bg-brand-800 active:bg-brand-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Bayar
          </button>
        </div>
      )}

      {cartOpen && (
        <Sheet title="Keranjang" onClose={() => setCartOpen(false)}>
          <div className="-m-4 flex min-h-[50dvh] flex-col">
            <CartPanel onPay={() => navigate('/bayar')} />
          </div>
        </Sheet>
      )}

      {choosing && (
        <VariantSheet
          product={choosing}
          index={index}
          onClose={() => setChoosing(null)}
          onAdd={(variantIds) => {
            dispatch({ type: 'add', productId: choosing.id, variantIds });
            setChoosing(null);
          }}
        />
      )}
    </main>
  );
}

function ProductTile({
  product,
  hasVariants,
  onHand,
  inCartQty,
  onTap,
}: {
  product: Product;
  hasVariants: boolean;
  /** null when the product does not track stock. Selling stays possible at 0. */
  onHand: number | null;
  inCartQty: number;
  onTap: () => void;
}) {
  const imageUrl = useImageUrl(product.imageId);
  const stockText = onHand === null ? null : formatStock(onHand, product.lowStockThreshold);
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={`${product.name} ${formatRupiah(product.price)}${stockText ? `, ${stockText}` : ''}${inCartQty > 0 ? `, ${inCartQty} di keranjang` : ''}`}
      className={`relative flex h-full min-h-24 w-full cursor-pointer flex-col overflow-hidden rounded-2xl text-left shadow-xs transition-all duration-150 select-none active:scale-[0.98] ${
        inCartQty > 0
          ? 'bg-brand-50/50 ring-2 ring-brand-600 hover:bg-brand-50/80 active:bg-brand-50'
          : 'bg-white ring-1 ring-slate-200/90 hover:bg-brand-50/30 hover:ring-brand-300 active:bg-brand-50 active:ring-brand-600'
      }`}
    >
      {inCartQty > 0 && (
        <span
          aria-hidden
          className="absolute top-2 right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-700 px-1.5 text-xs font-bold text-white tabular-nums shadow-sm"
        >
          {inCartQty}
        </span>
      )}
      {imageUrl && <img src={imageUrl} alt="" className="aspect-[4/3] w-full object-cover" />}
      <span className="flex flex-1 flex-col justify-between gap-2 p-4">
        <span className={inCartQty > 0 && !imageUrl ? 'pr-7' : ''}>
          <span className="block text-base leading-snug font-semibold">{product.name}</span>
          {hasVariants && <span className="text-sm text-slate-500">Ada pilihan</span>}
        </span>
        <span className="flex flex-wrap items-center justify-between gap-1">
          <span className="text-base font-bold text-brand-800">{formatRupiah(product.price)}</span>
          {onHand !== null && stockText && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                STOCK_TONE[stockStatus(onHand, product.lowStockThreshold)]
              }`}
            >
              {stockText}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
