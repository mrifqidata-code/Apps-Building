import { useMemo } from 'react';
import { Link } from 'react-router';
import guideMarkdown from '../../../docs/panduan.md?raw';
import { useSession } from '../../app/session-context';
import { parseGuide } from '../../domain/guide-markdown';
import { SupportLink } from '../../ui/SupportLink';
import { GuideBlocks } from './GuideBlocks';

/** Opened from the sign-in screen there is no menu, so offer the way back. */
export function BackToSignIn() {
  const { user } = useSession();
  if (user) return null;
  return (
    <Link to="/masuk" className="flex min-h-12 items-center font-semibold text-brand-800">
      ← Kembali ke layar masuk
    </Link>
  );
}

/** The guide from docs/panduan.md, bundled into the app so it opens offline. */
export function HelpPage() {
  const { store } = useSession();
  const guide = useMemo(() => parseGuide(guideMarkdown), []);
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-3 p-3 sm:p-4">
      <BackToSignIn />
      <h1 className="text-lg font-bold">Bantuan</h1>
      <div className="text-sm text-slate-600">
        <GuideBlocks blocks={guide.intro} />
      </div>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/80">
        {guide.sections.map((section) => (
          <details key={section.title} className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 px-3.5 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-brand-50/40">
              <span className="flex-1">{section.title}</span>
              <span
                aria-hidden
                className="text-xl leading-none text-slate-400 transition group-open:rotate-90"
              >
                ›
              </span>
            </summary>
            <div className="flex flex-col gap-2.5 px-3.5 pb-3 text-sm text-slate-700">
              <GuideBlocks blocks={section.blocks} />
            </div>
          </details>
        ))}
      </div>
      <section aria-label="Hubungi kami" className="flex flex-col gap-2 pt-1">
        <SupportLink
          message={`Halo, saya butuh bantuan memakai Reqap (toko ${store.name}).`}
          label="Hubungi kami lewat WhatsApp"
        />
        <nav
          aria-label="Dokumen"
          className="flex flex-wrap justify-center gap-x-4 text-xs sm:text-sm"
        >
          <Link to="/syarat" className="flex min-h-10 items-center text-brand-800 underline">
            Syarat Layanan
          </Link>
          <Link to="/privasi" className="flex min-h-10 items-center text-brand-800 underline">
            Kebijakan Privasi
          </Link>
        </nav>
      </section>
    </main>
  );
}
