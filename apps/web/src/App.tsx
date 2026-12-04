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
  const { open } = useReserve();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (open) setLoaded(true);
  }, [open]);
  if (!loaded) return null;
  return (
    <Suspense fallback={null}>
      <ReserveDialog />
    </Suspense>
  );
}
