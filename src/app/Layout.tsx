import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useCachedPlan } from '../cloud/plan';
import { syncLabel, syncTone } from '../cloud/status-text';
import { useSyncStatus } from '../cloud/sync-manager';
import { signOut } from '../db/auth';
import { db } from '../db/db';
import { planReminderText } from '../domain/plan';
import { nowIso } from '../domain/time';
import { InstallButton } from '../pwa/InstallButton';
import { useStockAlerts } from '../features/stok/useStock';
import { useOnlineStatus } from '../ui/useOnlineStatus';
import { useSession } from './session-context';

export function Layout() {
  const { store, user, isOwner } = useSession();
  const online = useOnlineStatus();
  const sync = useSyncStatus();
  const navigate = useNavigate();
  const tone = syncTone(sync, online);
  const { pathname } = useLocation();
  const stock = useStockAlerts(store.id);
  const nav = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The owner's menu is wider than a phone: keep the current page's tab in view.
    nav.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    // Every page shares one scrolling area, so a new page would open where the last one was.
    content.current?.scrollTo({ top: 0 });
  }, [pathname]);

  const links = [
    { to: '/', label: 'Kasir', end: true },
    { to: '/riwayat', label: 'Riwayat' },
    { to: '/kas', label: 'Kas' },
    // Only stores that track stock for some product need this menu.
    ...(stock?.tracked ? [{ to: '/stok', label: 'Stok', badge: stock.alerts }] : []),
    ...(isOwner
      ? [
          { to: '/laporan', label: 'Laporan' },
          { to: '/produk', label: 'Produk' },
          { to: '/pengaturan', label: 'Pengaturan' },
        ]
      : []),
    { to: '/bantuan', label: 'Bantuan' },
  ];

  return (
    <div className="flex h-dvh flex-col">
      <header className="shrink-0 border-b border-slate-200/90 bg-white pt-[env(safe-area-inset-top)] text-slate-900">
        <div className="flex items-center gap-2.5 px-4 pt-3 pb-2">
          <img
            src="/pwa-192x192.png"
            alt=""
            className="size-8 shrink-0 rounded-lg shadow-xs ring-1 ring-slate-200"
          />
          <h1 className="flex-1 truncate text-lg font-bold tracking-tight text-brand-950">
            {store.name}
          </h1>
          <InstallButton />
          {user && (
            <button
              type="button"
              className="flex min-h-12 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-slate-100 px-3.5 text-sm font-semibold text-slate-800 transition-colors select-none hover:bg-slate-200/80 active:bg-slate-200"
              onClick={async () => {
                await signOut(db);
                navigate('/masuk');
              }}
              aria-label={`${user.name}, ganti pengguna`}
            >
              {user.name} ⇄
            </button>
          )}
          {/* Connection, or sync state once this device is connected to the cloud. */}
          <span
            className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ring-1 ${
              tone === 'ok'
                ? 'bg-emerald-50 text-emerald-800 ring-emerald-200/80'
                : tone === 'wait'
                  ? 'bg-amber-50 text-amber-900 ring-amber-200/80'
                  : 'bg-red-50 text-red-800 ring-red-200/80'
            }`}
            data-testid="status-koneksi"
          >
            <span
              aria-hidden
              className={`size-2 rounded-full ${
                tone === 'ok' ? 'bg-emerald-500' : tone === 'wait' ? 'bg-amber-500' : 'bg-red-500'
              }`}
            />
            {syncLabel(sync, online)}
          </span>
        </div>
        {user && (
          <div className="relative">
            <div className="no-scrollbar flex items-center overflow-x-auto px-2 pr-8">
              <nav ref={nav} aria-label="Menu utama" className="flex flex-1 gap-1">
                {links.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.end}
                    aria-label={
                      'badge' in link && link.badge
                        ? `${link.label}, ${link.badge} perlu diisi ulang`
                        : undefined
                    }
                    className={({ isActive }) =>
                      `flex min-h-12 shrink-0 items-center gap-1.5 border-b-[3px] px-3 text-sm font-semibold transition-colors select-none ${
                        isActive
                          ? 'border-brand-700 text-brand-800'
                          : 'border-transparent text-slate-600 hover:text-brand-800'
                      }`
                    }
                  >
                    {link.label}
                    {'badge' in link && link.badge ? (
                      <span className="flex min-w-5 items-center justify-center rounded-full bg-amber-300 px-1.5 text-xs font-bold text-amber-950 tabular-nums">
                        {link.badge}
                      </span>
                    ) : null}
                  </NavLink>
                ))}
              </nav>
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent sm:hidden"
            />
          </div>
        )}
      </header>
      {isOwner && <PlanReminder />}
      <div ref={content} className="min-h-0 flex-1 overflow-y-auto">
        <Outlet />
      </div>
    </div>
  );
}

/** Tells the owner, on every screen, that the plan is about to end or has ended. */
function PlanReminder() {
  const plan = useCachedPlan();
  const text = plan ? planReminderText(plan, nowIso()) : null;
  if (!text) return null;
  return (
    <div
      role="status"
      className="flex shrink-0 items-center gap-2 bg-amber-100 px-4 py-1 text-sm text-amber-950"
    >
      <span className="flex-1">{text}</span>
      <Link to="/pengaturan" className="flex min-h-12 items-center px-2 font-semibold underline">
        Perpanjang
      </Link>
    </div>
  );
}
