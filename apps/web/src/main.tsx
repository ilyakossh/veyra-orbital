import '@fontsource-variable/geist/wght.css';
import '@fontsource-variable/geist-mono/wght.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import './styles.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

// The design system page is a separate, lazy route: it adds nothing to the landing bundle.
const Styleguide = lazy(() => import('./design/Styleguide'));
const isStyleguide = ['/styleguide', '/styleguide/'].includes(window.location.pathname);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 2 },
    // Never auto-retry a booking: the user decides, and the idempotency key keeps it safe if they do.
    mutations: { retry: false },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* "user" = honour prefers-reduced-motion for every Framer animation */}
      <MotionConfig reducedMotion="user">
        {isStyleguide ? (
          <Suspense fallback={null}>
            <Styleguide />
          </Suspense>
        ) : (
          <App />
        )}
      </MotionConfig>
    </QueryClientProvider>
  </StrictMode>,
);
