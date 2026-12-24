import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link } from 'react-router';
import cardBg from '../../assets/card-bg.jpg';
import { useSession } from '../../app/session-context';
import { db } from '../../db/db';
import type { CashMovementType, Shift } from '../../db/schema';
import { formatRupiah } from '../../domain/money';
import { CASH_MOVEMENT_LABELS, formatCashDifference } from '../../domain/shift';
import { formatJakartaDateTime, jakartaParts } from '../../domain/time';
import { CashMovementSheet } from './CashMovementSheet';
import { OpenShiftPanel } from './OpenShiftPanel';
import { useOpenShift, useShiftDetails } from './useShift';

const card = 'flex flex-col gap-2 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200/80';

const clock = (at: string) => {
  const { hour, minute } = jakartaParts(at);
  return `${String(hour).padStart(2, '0')}.${String(minute).padStart(2, '0')}`;
};

/** The cash drawer of this device: open it, record kas masuk/keluar, close it. */
export function ShiftPage() {
  const { device } = useSession();
  const shift = useOpenShift(device.id);
  if (shift === undefined) return null;
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-3 p-3 sm:p-4">
      <h1 className="text-lg font-bold">Kas</h1>
      {shift ? <OpenShift shift={shift} /> : <OpenShiftPanel />}
      <ClosedShifts deviceId={device.id} />
    </main>
  );
}

function OpenShift({ shift }: { shift: Shift }) {
  const { isOwner } = useSession();
  const details = useShiftDetails(shift.id);
  const [sheet, setSheet] = useState<CashMovementType | null>(null);
  const [hideExpected, setHideExpected] = useState(false);
  if (!details) return null;
  const { summary, movements } = details;

  return (
    <>
      {/* Compact wondr-inspired dual card row + 4-column quick actions */}
      <section aria-label="Kasir sedang buka" className="flex flex-col gap-3">
        <div className="flex items-stretch gap-2.5">
          <Link
            to={isOwner ? '/laporan' : '/riwayat'}
            className="flex w-22 shrink-0 flex-col justify-between rounded-2xl bg-gradient-to-b from-sky-100 to-brand-100 p-3 text-brand-950 transition-transform active:scale-[0.98]"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-white text-brand-800 shadow-xs">
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-4.5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11 3.055A9.001 9.001 0 1 0 20.945 13H11V3.055Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20.488 9H15V3.512A9.025 9.025 0 0 1 20.488 9Z"
                />
              </svg>
            </span>
            <span className="text-xs leading-tight font-bold">
              {isOwner ? 'Lihat Laporan' : 'Lihat Riwayat'}
            </span>
          </Link>

          <div
            className="relative flex min-w-0 flex-1 flex-col justify-between gap-2.5 overflow-hidden rounded-2xl bg-brand-800 bg-cover bg-right p-4 text-white shadow-sm"
            style={{ backgroundImage: `url(${cardBg})` }}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-950/35 via-brand-900/10 to-transparent"
            />

            <div className="relative flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wide text-brand-100 uppercase">
                  Laci Kasir · {details.openedByName}
                </p>
                <p className="text-[11px] text-brand-100/90">
                  Sejak {formatJakartaDateTime(shift.openedAt)}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-brand-800 shadow-xs">
                Kasir buka
              </span>
            </div>

            <div className="relative flex flex-col gap-0.5">
              {isOwner ? (
                <>
                  <span className="text-[11px] text-brand-100">Seharusnya di laci sekarang</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl font-bold tracking-tight tabular-nums sm:text-2xl">
                      {hideExpected ? 'Rp••••••••' : formatRupiah(summary.expectedCash)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setHideExpected((v) => !v)}
                      aria-label={hideExpected ? 'Tampilkan nominal' : 'Sembunyikan nominal'}
                      className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
                    >
                      <svg
                        aria-hidden
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="size-4"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7Z"
                        />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-[11px] text-brand-100">Modal awal</span>
                  <span className="text-xl font-bold tracking-tight tabular-nums sm:text-2xl">
                    {formatRupiah(shift.openingCash)}
                  </span>
                </>
              )}
              <p className="text-[11px] text-brand-100 tabular-nums">
                {isOwner ? `Modal awal ${formatRupiah(shift.openingCash)} · ` : ''}
                {summary.transactions} transaksi
              </p>
            </div>
          </div>
        </div>

        {isOwner && (
          <p className="text-xs text-slate-500">
            Angka &quot;seharusnya di laci&quot; hanya terlihat oleh pemilik. Kasir menghitung uang
            dulu saat tutup kasir.
          </p>
        )}

        {/* Compact 4-column pastel squircle quick actions */}
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setSheet('out')}
            className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-1 text-center transition-transform select-none active:scale-95"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-sky-100 text-brand-950 shadow-xs">
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
              </svg>
            </span>
            <span className="text-[11px] leading-tight font-semibold text-slate-800 sm:text-xs">
              − Kas keluar
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSheet('in')}
            className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-1 text-center transition-transform select-none active:scale-95"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-950 shadow-xs">
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
              </svg>
            </span>
            <span className="text-[11px] leading-tight font-semibold text-slate-800 sm:text-xs">
              + Kas masuk
            </span>
          </button>

          <Link
            to="/kas/tutup"
            className="flex flex-col items-center gap-1.5 rounded-xl p-1 text-center transition-transform select-none active:scale-95"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-100 text-brand-950 shadow-xs">
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                />
              </svg>
            </span>
            <span className="text-[11px] leading-tight font-semibold text-slate-800 sm:text-xs">
              Tutup kasir
            </span>
          </Link>

          <Link
            to="/riwayat"
            className="flex flex-col items-center gap-1.5 rounded-xl p-1 text-center transition-transform select-none active:scale-95"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-950 shadow-xs">
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z"
                />
              </svg>
            </span>
            <span className="text-[11px] leading-tight font-semibold text-slate-800 sm:text-xs">
              Riwayat
            </span>
          </Link>
        </div>
      </section>

      <section aria-label="Kas masuk dan keluar" className={card}>
        <h2 className="text-sm font-bold text-slate-800">Kas masuk/keluar</h2>
        {movements.length === 0 ? (
          <p className="text-xs text-slate-500">
            Belum ada. Catat setiap uang yang keluar dari laci selain kembalian, misalnya untuk
            belanja es batu.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-slate-100">
            {movements.map((m) => (
              <li key={m.id} className="flex min-h-10 items-center gap-2.5 py-1.5 text-sm">
                <span className="w-11 shrink-0 text-xs text-slate-500 tabular-nums">
                  {clock(m.createdAt)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-slate-900">{m.reason}</span>
                  <span className="text-xs text-slate-500">{CASH_MOVEMENT_LABELS[m.type]}</span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {m.type === 'out' ? '−' : '+'}
                  {formatRupiah(m.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {sheet && <CashMovementSheet type={sheet} onClose={() => setSheet(null)} />}
    </>
  );
}

/** The last closings on this device, newest first. */
function ClosedShifts({ deviceId }: { deviceId: string }) {
  const shifts = useLiveQuery(
    async () =>
      (await db.shifts.where('deviceId').equals(deviceId).reverse().sortBy('openedAt'))
        .filter((s) => s.closedAt && !s.deletedAt)
        .slice(0, 10),
    [deviceId],
  );
  if (!shifts?.length) return null;
  return (
    <section aria-label="Riwayat tutup kasir" className={card}>
      <h2 className="text-sm font-bold text-slate-800">Riwayat tutup kasir</h2>
      <ul className="flex flex-col divide-y divide-slate-100">
        {shifts.map((s) => (
          <li key={s.id}>
            <Link to={`/kas/${s.id}`} className="flex min-h-11 items-center gap-2.5 py-1.5 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-slate-900">
                  {formatJakartaDateTime(s.openedAt)} – {clock(s.closedAt!)}
                </span>
                <span className="text-xs text-slate-500">
                  Uang fisik {formatRupiah(s.countedCash ?? 0)}
                </span>
              </span>
              <DifferenceBadge difference={s.cashDifference ?? 0} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DifferenceBadge({ difference }: { difference: number }) {
  const tone =
    difference === 0
      ? 'bg-emerald-100 text-emerald-900'
      : difference < 0
        ? 'bg-red-100 text-red-900'
        : 'bg-amber-100 text-amber-900';
  return (
    <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${tone}`}>
      {formatCashDifference(difference)}
    </span>
  );
}
