import { useEffect, useRef, useState } from 'react';

/**
 * Kapanış animasyonu için değeri kısa süre ekranda tutar.
 * value null olunca: son değer `closing=true` ile `ms` boyunca döner, sonra null.
 * Art arda aç/kapa durumunda zamanlayıcı iptal edilir; animasyon bozulmaz.
 */
export function useExitTransition<T>(value: T | null, ms = 200): { rendered: T | null; closing: boolean } {
  const [rendered, setRendered] = useState<T | null>(value);
  const [closing, setClosing] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    if (value !== null) {
      setRendered(value);
      setClosing(false);
      return;
    }
    if (rendered === null) return;
    setClosing(true);
    timer.current = window.setTimeout(() => {
      setRendered(null);
      setClosing(false);
      timer.current = null;
    }, ms);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, ms]);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  return { rendered: value ?? rendered, closing: value === null && closing };
}
