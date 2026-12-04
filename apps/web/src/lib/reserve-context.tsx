import type { TierId } from '@veyra/shared';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

interface ReserveState {
  open: boolean;
  initialTier: TierId;
  openReserve: (tier?: TierId) => void;
  setOpen: (open: boolean) => void;
}

const Ctx = createContext<ReserveState | null>(null);

export function ReserveProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [initialTier, setInitialTier] = useState<TierId>('zenith');
  const openReserve = useCallback((tier?: TierId) => {
    if (tier) setInitialTier(tier);
    setOpen(true);
  }, []);
  const value = useMemo(() => ({ open, initialTier, openReserve, setOpen }), [open, initialTier, openReserve]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useReserve() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useReserve must be used inside <ReserveProvider>');
  return ctx;
}
