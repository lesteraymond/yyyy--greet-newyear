import { useMemo } from 'react';
import type { CSSProperties } from 'react';

interface ConfettiItem {
  id: number;
  className: string;
  style: CSSProperties;
  content?: string;
}

export function SparkleLayer() {
  const items = useMemo<ConfettiItem[]>(() => {
    const result: ConfettiItem[] = [];
    for (let i = 0; i < 36; i++) {
      const isHeart = i % 5 === 0;
      const isStrip = !isHeart && i % 3 === 0;
      const className = isHeart
        ? 'confetti heart'
        : isStrip
          ? 'confetti strip'
          : i % 2 === 0
            ? 'confetti'
            : 'confetti alt';
      const sway = (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 24);

      if (isHeart) {
        result.push({
          id: i,
          className,
          content: i % 10 === 0 ? '♡' : '♥',
          style: {
            left: `${Math.random() * 100}%`,
            fontSize: `${10 + Math.random() * 6}px`,
            color: i % 10 === 0 ? '#C6973B' : '#C96A7A',
            '--sway': `${sway}px`,
            animationDuration: `${10 + Math.random() * 10}s`,
            animationDelay: `-${Math.random() * 18}s`,
          } as CSSProperties,
        });
      } else {
        const w = isStrip ? 4 : 4 + Math.random() * 4.5;
        const h = isStrip ? 10 : w;
        result.push({
          id: i,
          className,
          style: {
            left: `${Math.random() * 100}%`,
            width: `${w}px`,
            height: `${h}px`,
            '--sway': `${sway}px`,
            animationDuration: `${9 + Math.random() * 10}s`,
            animationDelay: `-${Math.random() * 18}s`,
          } as CSSProperties,
        });
      }
    }
    return result;
  }, []);

  return (
    <div className="sparkle-layer" aria-hidden="true">
      {items.map((item) => (
        <span key={item.id} className={item.className} style={item.style}>
          {item.content}
        </span>
      ))}
    </div>
  );
}
