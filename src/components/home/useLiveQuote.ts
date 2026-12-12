import { useEffect, useState } from 'react';
import { amsterdamClock, computeLivePay, type LiveCardInput, type LivePay } from './livePay';

/** One Amsterdam clock for every screen that shows live pay. */
export function useAmsterdamClock() {
  const [clock, setClock] = useState(() => amsterdamClock());
  useEffect(() => {
    const id = setInterval(() => setClock(amsterdamClock()), 1000);
    return () => clearInterval(id);
  }, []);
  return clock;
}

/** Same net, instant amount and arrival as the home card for this shift. */
export function useLiveQuote(card: LiveCardInput | null): LivePay | null {
  const clock = useAmsterdamClock();
  if (!card) return null;
  return computeLivePay(card, clock.minutes, clock.seconds);
}
