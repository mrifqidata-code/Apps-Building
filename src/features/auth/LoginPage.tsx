import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useSession } from '../../app/session-context';
import { isCloudConfigured } from '../../cloud/client';
import { useCloudLink } from '../../cloud/hooks';
import { pinCheckMessage, setUserPin, signIn } from '../../db/auth';
import { db } from '../../db/db';
import type { User } from '../../db/schema';
import { nowIso } from '../../domain/time';
import { Button, ErrorText } from '../../ui/kit';
import { errorMessage } from '../../ui/errors';
import { PinPad } from '../../ui/PinPad';

const ROLE_LABEL = { owner: 'Pemilik', cashier: 'Kasir' } as const;
const ownerFirst = (u: User) => (u.role === 'owner' ? 0 : 1);

export function LoginPage() {
  const { store, user: activeUser } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const users = useLiveQuery(
    () =>
      db.users
        .where({ storeId: store.id })
        .filter((u) => u.active && !u.deletedAt)
        .toArray()
        .then((list) =>
          list.sort((a, b) => ownerFirst(a) - ownerFirst(b) || a.name.localeCompare(b.name)),
        ),
    [store.id],
  );
  const [selected, setSelected] = useState<User | null>(null);
  const link = useCloudLink();

  if (activeUser) return <Navigate to={from} replace />;

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-col gap-6 p-6">
      <div className="flex flex-col items-center gap-2 pt-2 text-center">
        <img
          src="/pwa-192x192.png"
          alt=""
          className="size-20 rounded-2xl shadow-sm ring-1 ring-brand-200/80"
        />
        <p className="text-sm font-semibold text-brand-800">{store.name}</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {selected ? selected.name : 'Siapa yang bertugas?'}
        </h1>
        {!selected && (
          <p className="text-sm text-slate-500">Pilih nama Anda untuk mulai bertugas.</p>
        )}
      </div>

      {selected ? (
        <PinStep
          user={selected}
          // On a paired cashier phone the owner's PIN comes from the owner's own phone.
          canCreatePin={!(selected.role === 'owner' && link?.role === 'device')}
          onBack={() => setSelected(null)}
          onSignedIn={() => navigate(from, { replace: true })}
        />
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Pengguna">
          {users?.map((u) => {
            const initial = u.name.trim().charAt(0).toUpperCase() || '?';
            const isOwnerRole = u.role === 'owner';
            return (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => setSelected(u)}
                  className="flex min-h-18 w-full cursor-pointer items-center gap-4 rounded-2xl bg-white px-4 py-3 text-left shadow-xs ring-1 ring-slate-200 transition-all duration-150 select-none hover:bg-brand-50/40 hover:ring-brand-300 active:scale-[0.99] active:bg-brand-50"
                >
                  <span
                    aria-hidden
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-base font-bold ${
                      isOwnerRole ? 'bg-brand-100 text-brand-800' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {initial}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-base font-semibold text-slate-900">
                      {u.name}
                    </span>
                    <span className="text-sm text-slate-500">{ROLE_LABEL[u.role]}</span>
                  </span>
                  <svg
                    aria-hidden
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="size-5 shrink-0 text-slate-400"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {!selected && link === null && isCloudConfigured() && (
        <nav
          aria-label="Hubungkan HP ini"
          className="mt-auto flex flex-col gap-2 border-t border-slate-200 pt-4 text-center"
        >
          <p className="text-sm text-slate-500">Toko sudah memakai aplikasi ini di HP lain?</p>
          <Link
            to="/pasang"
            className="flex min-h-12 items-center justify-center rounded-xl bg-white font-semibold text-brand-800 ring-1 ring-slate-300"
          >
            Pasang HP kasir dengan kode
          </Link>
          <Link
            to="/akun"
            className="flex min-h-12 items-center justify-center rounded-xl font-semibold text-brand-800"
          >
            Masuk akun pemilik (email)
          </Link>
        </nav>
      )}
      {!selected && (
        <Link
          to="/bantuan"
          className="mx-auto flex min-h-12 items-center px-4 text-sm font-semibold text-brand-800 underline"
        >
          Panduan pemakaian
        </Link>
      )}
    </main>
  );
}

function PinStep({
  user,
  canCreatePin,
  onBack,
  onSignedIn,
}: {
  user: User;
  canCreatePin: boolean;
  onBack: () => void;
  onSignedIn: () => void;
}) {
  const creating = !user.pinHash;
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const instruction = creating
    ? firstPin
      ? 'Ulangi PIN baru untuk memastikan.'
      : 'Buat PIN baru (4–6 angka). PIN dipakai setiap kali masuk.'
    : 'Masukkan PIN Anda.';

  const submit = async (pin: string) => {
    setError(null);
    setBusy(true);
    try {
      if (creating && !firstPin) {
        setFirstPin(pin);
        return;
      }
      if (creating) {
        if (pin !== firstPin) {
          setFirstPin(null);
          setError('PIN tidak sama. Silakan buat ulang.');
          return;
        }
        await setUserPin(db, user.id, pin, nowIso());
      }
      const result = await signIn(db, user.id, pin);
      if (result.ok) onSignedIn();
      else setError(pinCheckMessage(result));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (creating && !canCreatePin) {
    return (
      <div className="flex flex-col gap-5">
        <p className="rounded-xl bg-amber-50 p-4 text-center text-amber-900">
          PIN pemilik belum dibuat. Buat dulu di HP pemilik (yang masuk dengan email), lalu tunggu
          sampai tersinkron ke HP ini.
        </p>
        <Button variant="ghost" onClick={onBack}>
          ← Pilih pengguna lain
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-center text-slate-600">{instruction}</p>
      <ErrorText>{error}</ErrorText>
      <PinPad
        key={firstPin ?? 'first'}
        busy={busy}
        onSubmit={submit}
        submitLabel={creating ? (firstPin ? 'Simpan' : 'Lanjut') : 'Masuk'}
      />
      <Button variant="ghost" onClick={onBack}>
        ← Pilih pengguna lain
      </Button>
    </div>
  );
}
