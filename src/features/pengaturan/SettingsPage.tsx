import { CloudSection } from './CloudSection';
import { EmptyDeviceSection } from './EmptyDeviceSection';
import { PrinterSection } from './PrinterSection';
import { QrisSection } from './QrisSection';
import { StoreSection } from './StoreSection';
import { DiscountLimitSection, TaxSection } from './TaxSection';
import { UsersSection } from './UsersSection';

const JUMPS = [
  { id: 'bagian-akun', label: 'Akun' },
  { id: 'bagian-toko', label: 'Toko' },
  { id: 'bagian-printer', label: 'Printer' },
  { id: 'bagian-pajak', label: 'Pajak' },
  { id: 'bagian-diskon', label: 'Diskon' },
  { id: 'bagian-qris', label: 'QRIS' },
  { id: 'bagian-pengguna', label: 'Pengguna' },
  { id: 'bagian-reset', label: 'Kosongkan HP' },
] as const;

export function SettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 p-4">
      <h1 className="text-xl font-bold">Pengaturan</h1>
      <nav
        aria-label="Bagian pengaturan"
        className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
      >
        {JUMPS.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="flex min-h-11 shrink-0 items-center rounded-full bg-white px-4 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition-colors select-none hover:bg-brand-50 hover:text-brand-800 hover:ring-brand-300"
          >
            {item.label}
          </a>
        ))}
      </nav>
      <div id="bagian-akun" className="scroll-mt-4">
        <CloudSection />
      </div>
      <div id="bagian-toko" className="scroll-mt-4">
        <StoreSection />
      </div>
      <div id="bagian-printer" className="scroll-mt-4">
        <PrinterSection />
      </div>
      <div id="bagian-pajak" className="scroll-mt-4">
        <TaxSection />
      </div>
      <div id="bagian-diskon" className="scroll-mt-4">
        <DiscountLimitSection />
      </div>
      <div id="bagian-qris" className="scroll-mt-4">
        <QrisSection />
      </div>
      <div id="bagian-pengguna" className="scroll-mt-4">
        <UsersSection />
      </div>
      <div id="bagian-reset" className="scroll-mt-4">
        <EmptyDeviceSection />
      </div>
    </main>
  );
}
