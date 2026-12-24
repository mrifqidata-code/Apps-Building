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
    <div className="flex h-dvh flex-col bg-canvas">
      <header className="shrink-0 bg-canvas pt-[env(safe-area-inset-top)] text-slate-900">
        {/* Compact single top bar: logo + store/greeting on left, status & switch-user on right */}
        <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-3 py-2 sm:px-4">
          <img
            src="/pwa-192x192.png"
            alt=""
            className="size-8 shrink-0 rounded-xl shadow-xs ring-1 ring-slate-200/80"
          />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm leading-tight font-bold tracking-tight text-brand-950 sm:text-base">
              {store.name}
            </h1>
            {user && (
              <p className="truncate text-xs leading-tight text-slate-500">Hi, {user.name}!</p>
            )}
          </div>
          <InstallButton />
          {/* Connection, or sync state once this device is connected to the cloud. */}
          <span
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
              tone === 'ok'
                ? 'bg-white text-emerald-800 ring-emerald-200'
                : tone === 'wait'
                  ? 'bg-amber-50 text-amber-900 ring-amber-200'
                  : 'bg-red-50 text-red-800 ring-red-200'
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
          {user && (
            <button
              type="button"
              className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-white px-2.5 text-xs font-semibold text-slate-800 shadow-xs ring-1 ring-slate-200/90 transition-colors select-none hover:bg-brand-50 hover:text-brand-800 active:bg-slate-100 sm:px-3"
              onClick={async () => {
                await signOut(db);
                navigate('/masuk');
              }}
              aria-label={`${user.name}, ganti pengguna`}
            >
              <span className="sm:hidden">Ganti</span>
              <span className="hidden sm:inline">{user.name}</span>
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="size-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 4h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-3M9 14l4-4-4-4M13 10H3"
                />
              </svg>
            </button>
          )}
        </div>

        {/* Zero-swipe mobile navigation: 1 row for cashier, 2 neat 4-col rows for owner; 1 pill bar on desktop */}
        {user && (
          <div className="mx-auto w-full max-w-6xl px-3 pb-2 sm:px-4">
            <div className="rounded-2xl bg-white p-1 shadow-xs ring-1 ring-slate-200/80 sm:rounded-full">
              <nav
                ref={nav}
                aria-label="Menu utama"
                className={`grid gap-1 sm:flex sm:items-center ${
                  links.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
                }`}
              >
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
                      `flex h-9 items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold transition-all duration-150 select-none sm:shrink-0 sm:rounded-full sm:px-3.5 sm:text-sm ${
                        isActive
                          ? 'bg-brand-700 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
                      }`
                    }
                  >
                    <span className="truncate">{link.label}</span>
                    {'badge' in link && link.badge ? (
                      <span className="flex min-w-4 shrink-0 items-center justify-center rounded-full bg-amber-300 px-1 text-[10px] font-bold text-amber-950 tabular-nums sm:min-w-4.5 sm:text-[11px]">
                        {link.badge}
                      </span>
                    ) : null}
                  </NavLink>
                ))}
              </nav>
            </div>
          </div>
        )}
      </header>
      {isOwner && <PlanReminder />}
      <div
        ref={content}
        className="min-h-0 flex-1 overflow-y-auto rounded-t-2xl bg-white shadow-[0_-2px_10px_rgba(15,46,84,0.04)] ring-1 ring-slate-200/60"
      >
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
