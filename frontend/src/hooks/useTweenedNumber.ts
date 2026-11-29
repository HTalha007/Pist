import { useEffect, useRef, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// --ease-out: cubic-bezier(0.22, 1, 0.36, 1) yaklaşığı
const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5);

/**
 * Sayıyı hedef değere ~400ms'de yumuşakça taşır (yalnızca görüntüleme).
 * Art arda hızlı değişimlerde mevcut ara değerden yeni hedefe devam eder; takılma/sıçrama olmaz.
 */
export function useTweenedNumber(target: number | null, duration = 400): number | null {
  const [value, setValue] = useState<number | null>(target);
  const fromRef = useRef<number | null>(target);
  const frameRef = useRef<number | null>(null);
  const currentRef = useRef<number | null>(target);

  useEffect(() => {
    if (target === null || currentRef.current === null || prefersReducedMotion()) {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      currentRef.current = target;
      setValue(target);
      return;
    }
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    fromRef.current = currentRef.current;
    const from = fromRef.current ?? target;
    if (from === target) return;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const next = from + (target - from) * easeOutQuint(t);
      currentRef.current = next;
      setValue(next);
      if (t < 1) frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [target, duration]);

  return value;
}
