import React from 'react';
import { useTweenedNumber } from '../../hooks/useTweenedNumber';

interface AnimatedNumberProps {
  value: number | null;
  format: (v: number) => string;
  /** value null olduğunda gösterilecek metin */
  fallback?: string;
  duration?: number;
  className?: string;
  style?: React.CSSProperties;
}

/** Değer değiştiğinde sayıyı 400ms'de yumuşakça geçirir. */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  format,
  fallback = '—',
  duration = 400,
  className,
  style,
}) => {
  const tweened = useTweenedNumber(value, duration);
  return (
    <span className={`tabular-nums ${className ?? ''}`} style={style}>
      {tweened === null ? fallback : format(tweened)}
    </span>
  );
};
