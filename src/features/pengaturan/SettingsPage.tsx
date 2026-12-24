import { CloudSection } from './CloudSection';
import { EmptyDeviceSection } from './EmptyDeviceSection';
import { PrinterSection } from './PrinterSection';
import { QrisSection } from './QrisSection';
import { StoreSection } from './StoreSection';
import { DiscountLimitSection, TaxSection } from './TaxSection';
import { UsersSection } from './UsersSection';

const JUMPS = [
  { id: 'bagian-toko', label: 'Toko', bg: 'bg-brand-100 text-brand-950', icon: 'store' },
  { id: 'bagian-qris', label: 'QRIS', bg: 'bg-amber-100 text-amber-950', icon: 'qris' },
  { id: 'bagian-pengguna', label: 'Kasir', bg: 'bg-emerald-100 text-emerald-950', icon: 'users' },
  { id: 'bagian-printer', label: 'Printer', bg: 'bg-indigo-100 text-indigo-950', icon: 'printer' },
  { id: 'bagian-pajak', label: 'Pajak', bg: 'bg-teal-100 text-teal-950', icon: 'tax' },
  { id: 'bagian-diskon', label: 'Diskon', bg: 'bg-violet-100 text-violet-950', icon: 'discount' },
  { id: 'bagian-akun', label: 'Cloud', bg: 'bg-sky-100 text-brand-950', icon: 'cloud' },
  { id: 'bagian-reset', label: 'Reset HP', bg: 'bg-rose-100 text-rose-950', icon: 'reset' },
] as const;

type IconKind = (typeof JUMPS)[number]['icon'];

function QuickIcon({ kind }: { kind: IconKind }) {
  const common = {
    'aria-hidden': true,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    className: 'size-6',
  };
  switch (kind) {
    case 'cloud':
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7 18a4.6 4.4 0 0 1 0-9 5 4.5 0 0 1 9.5-1A3.5 3.5 0 0 1 17 18H7Z"
          />
        </svg>
      );
    case 'store':
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 9.5 4.5 4h15L21 9.5M4 10v10h16V10M9 20v-6h6v6"
          />
        </svg>
      );
    case 'printer':
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7 8V4h10v4M6 17H4a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2M7 14h10v6H7v-6Z"
          />
        </svg>
      );
    case 'tax':
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 14 15 8m-5.5.5h.01M14.5 13.5h.01M5 4h14v16l-3.5-2-3.5 2-3.5-2L5 20V4Z"
          />
        </svg>
      );
    case 'discount':
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7 7h.01M3 11l8.586 8.586a2 2 0 0 0 2.828 0l5.172-5.172a2 2 0 0 0 0-2.828L11 3H3v8Z"
          />
        </svg>
      );
    case 'qris':
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 3h3m3 0v3m-6-3v3m3-6h3"
          />
        </svg>
      );
    case 'users':
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16 19a4 4 0 0 0-8 0m4-7a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7 7a3.5 3.5 0 0 0-3-3.46M17 6.5a2.5 2.5 0 0 1 0 5"
          />
        </svg>
      );
    case 'reset':
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 12a8 8 0 1 1 2.3 5.6M4 12V7m0 5h5"
          />
        </svg>
      );
  }
}

export function SettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-3 p-3 sm:p-4">
      <h1 className="text-lg font-bold">Pengaturan</h1>
      {/* Compact wondr-inspired 4-column pastel squircle icon grid */}
      <nav aria-label="Bagian pengaturan" className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {JUMPS.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="flex flex-col items-center gap-1 rounded-xl p-1 text-center transition-transform select-none active:scale-95"
          >
            <span
              className={`flex size-11 items-center justify-center rounded-2xl shadow-xs ${item.bg}`}
            >
              <QuickIcon kind={item.icon} />
            </span>
            <span className="text-[11px] leading-tight font-semibold text-slate-800 sm:text-xs">
              {item.label}
            </span>
          </a>
        ))}
      </nav>
      <section aria-label="Pengaturan utama" className="flex flex-col gap-2">
        <h2 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
          Pengaturan utama
        </h2>
        <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
          <div id="bagian-toko" className="scroll-mt-4">
            <StoreSection />
          </div>
          <div id="bagian-qris" className="scroll-mt-4">
            <QrisSection />
          </div>
          <div id="bagian-pengguna" className="scroll-mt-4 md:col-span-2">
            <UsersSection />
          </div>
        </div>
      </section>

      <section aria-label="Pengaturan lanjutan" className="flex flex-col gap-2 pt-1">
        <h2 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
          Pengaturan lanjutan
        </h2>
        <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
          <div id="bagian-printer" className="scroll-mt-4">
            <PrinterSection />
          </div>
          <div id="bagian-pajak" className="scroll-mt-4">
            <TaxSection />
          </div>
          <div id="bagian-diskon" className="scroll-mt-4">
            <DiscountLimitSection />
          </div>
          <div id="bagian-akun" className="scroll-mt-4">
            <CloudSection />
          </div>
          <div id="bagian-reset" className="scroll-mt-4 md:col-span-2">
            <EmptyDeviceSection />
          </div>
        </div>
      </section>
    </main>
  );
}
