import { lazy, Suspense, useEffect, useState } from 'react';
import { Journey } from './sections/Journey';
import { Faq } from './sections/Faq';
import { Footer } from './sections/Footer';
import { Hero } from './sections/Hero';
import { Nav } from './sections/Nav';
import { Station } from './sections/Station';
import { Tiers } from './sections/Tiers';
import { Centrepiece } from './sections/Centrepiece';
import { ReserveProvider, useReserve } from './lib/reserve-context';
import { useLenis } from './lib/useLenis';
import { ErrorBoundary } from './ui/ErrorBoundary';

// The reservation flow is not needed for first paint.
const ReserveDialog = lazy(() => import('./reserve/ReserveDialog'));

export function App() {
  useLenis();
  return (
    <ReserveProvider>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ivory focus:px-4 focus:py-2 focus:text-void"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Journey />
        <Station />
        <Centrepiece />
        <Tiers />
        <Faq />
      </main>
      <Footer />
      <ReserveMount />
    </ReserveProvider>
  );
}

/** Loads the reservation chunk on first open, then keeps it mounted so a draft survives closing. */
function ReserveMount() {
  const { open, setOpen } = useReserve();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (open) setLoaded(true);
  }, [open]);
  if (!loaded) return null;
  return (
    <ErrorBoundary
      fallback={() =>
        open ? (
          <div
            role="alertdialog"
            aria-labelledby="reserve-failed"
            className="glass fixed bottom-5 left-1/2 z-[70] w-[min(92vw,420px)] -translate-x-1/2 rounded-3xl p-5"
          >
            <p id="reserve-failed" className="text-[15px] text-ivory">
              The reservation form didn’t load.
            </p>
            <p className="mt-1 text-[13px] text-mist">Usually a fresh page fixes it. Nothing was submitted.</p>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => location.reload()} className="rounded-full bg-ivory px-4 py-2 text-[13px] text-void">
                Reload page
              </button>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2 text-[13px] text-mist hover:text-ivory">
                Dismiss
              </button>
            </div>
          </div>
        ) : null
      }
    >
      <Suspense fallback={null}>
        <ReserveDialog />
      </Suspense>
    </ErrorBoundary>
  );
}
