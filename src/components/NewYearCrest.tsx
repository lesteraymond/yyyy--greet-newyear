import { useCallback, useEffect, useRef } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { playFireworkPop } from '../utils/audio';

interface NewYearCrestProps {
  isOpen: boolean;
  onLaunchSparks: (cx: number, cy: number) => void;
  onLaunchRocket: (
    targetX: number,
    targetY: number,
    playSound: boolean,
    originX: number,
    originY: number
  ) => void;
}

export function NewYearCrest({
  isOpen,
  onLaunchSparks,
  onLaunchRocket,
}: NewYearCrestProps) {
  const crestShakeRef = useRef<HTMLDivElement | null>(null);
  const crestSpinRef = useRef<SVGGElement | null>(null);
  const crestAreaRef = useRef<SVGGElement | null>(null);
  const giftRefs = useRef<Array<SVGGElement | null>>([]);

  const activeCrestAnimRef = useRef<Animation | null>(null);
  const activeSpinAnimRef = useRef<Animation | null>(null);
  const spinAngleRef = useRef(0);
  const giftAnimsRef = useRef<WeakMap<Element, Animation>>(new WeakMap());
  const lidAnimsRef = useRef<WeakMap<Element, Animation>>(new WeakMap());
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const celebrateCrest = useCallback(() => {
    activeCrestAnimRef.current?.cancel();
    activeSpinAnimRef.current?.cancel();

    const shakeEl = crestShakeRef.current;
    if (shakeEl?.animate) {
      activeCrestAnimRef.current = shakeEl.animate(
        [
          { transform: 'translateX(0) rotate(0deg) scale(1)' },
          { transform: 'translateX(-3px) rotate(-5deg) scale(1.04)' },
          { transform: 'translateX(3px) rotate(4.5deg) scale(1.02)' },
          { transform: 'translateX(-2px) rotate(-3deg) scale(1.01)' },
          { transform: 'translateX(1.5px) rotate(2deg) scale(1)' },
          { transform: 'translateX(0) rotate(0deg) scale(1)' },
        ],
        { duration: 600, easing: 'cubic-bezier(.36,.07,.19,.97)' }
      );
    }

    const spinEl = crestSpinRef.current;
    if (spinEl?.animate) {
      const startAngle = spinAngleRef.current;
      spinAngleRef.current += 360;
      activeSpinAnimRef.current = spinEl.animate(
        [
          { transform: `rotate(${startAngle}deg)` },
          { transform: `rotate(${spinAngleRef.current}deg)` },
        ],
        {
          duration: 750,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        }
      );
    }

    playFireworkPop();
    const areaEl = crestAreaRef.current;
    if (areaEl) {
      const rect = areaEl.getBoundingClientRect();
      onLaunchSparks(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
  }, [onLaunchSparks]);

  const boinkGift = useCallback((gift: SVGGElement) => {
    giftAnimsRef.current.get(gift)?.cancel();
    if (gift.animate) {
      const anim = gift.animate(
        [
          { transform: 'translateY(0) scale(1, 1)' },
          { transform: 'translateY(2px) scale(1.18, 0.80)', offset: 0.22 },
          { transform: 'translateY(-14px) scale(0.90, 1.14)', offset: 0.48 },
          { transform: 'translateY(0) scale(1.10, 0.90)', offset: 0.72 },
          { transform: 'translateY(-4px) scale(0.97, 1.04)', offset: 0.86 },
          { transform: 'translateY(0) scale(1, 1)' },
        ],
        { duration: 700, easing: 'cubic-bezier(.22, 1, .36, 1)' }
      );
      giftAnimsRef.current.set(gift, anim);
    }
  }, []);

  const openGiftAndLaunch = useCallback(
    (gift: SVGGElement, playSound = true) => {
      boinkGift(gift);

      const lid = gift.querySelector('.gift-lid');
      if (lid && lid.animate) {
        lidAnimsRef.current.get(lid)?.cancel();
        const dir = Math.random() > 0.5 ? 1 : -1;
        const lidAnim = lid.animate(
          [
            { transform: 'translate(0, 0) rotate(0deg)' },
            {
              transform: `translate(${dir * 8}px, -24px) rotate(${dir * 45}deg)`,
              offset: 0.3,
            },
            {
              transform: `translate(${dir * 10}px, -26px) rotate(${dir * 52}deg)`,
              offset: 0.72,
            },
            {
              transform: `translate(${dir * 2}px, -3px) rotate(${dir * 8}deg)`,
              offset: 0.9,
            },
            { transform: 'translate(0, 0) rotate(0deg)' },
          ],
          { duration: 1500, easing: 'ease-in-out' }
        );
        lidAnimsRef.current.set(lid, lidAnim);
      }

      const rect = gift.getBoundingClientRect();
      const originX = rect.left + rect.width / 2;
      const originY = rect.top;
      const targetX = originX + (Math.random() - 0.5) * 140;
      const targetY = window.innerHeight * (0.14 + Math.random() * 0.24);
      setTimeout(() => {
        onLaunchRocket(targetX, targetY, playSound, originX, originY);
      }, 480);
    },
    [boinkGift, onLaunchRocket]
  );

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout>;
    const scheduleRandomGiftFirework = () => {
      const delay = 3600 + Math.random() * 3400;
      timerId = setTimeout(() => {
        const available = giftRefs.current.filter(
          (el): el is SVGGElement => el !== null
        );
        if (!document.hidden && !isOpenRef.current && available.length > 0) {
          const randomGift =
            available[Math.floor(Math.random() * available.length)];
          if (randomGift) openGiftAndLaunch(randomGift, false);
        }
        scheduleRandomGiftFirework();
      }, delay);
    };
    scheduleRandomGiftFirework();
    return () => clearTimeout(timerId);
  }, [openGiftAndLaunch]);

  const handleCrestKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      celebrateCrest();
    }
  };

  const triggerGiftBoink = (
    e: MouseEvent<SVGGElement> | KeyboardEvent<SVGGElement>,
    index: number
  ) => {
    e.stopPropagation();
    const gift = giftRefs.current[index];
    if (!gift) return;
    if (Math.random() < 0.45) {
      openGiftAndLaunch(gift, true);
    } else {
      boinkGift(gift);
    }
  };

  const handleGiftKeyDown = (
    e: KeyboardEvent<SVGGElement>,
    index: number
  ) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerGiftBoink(e, index);
    }
  };

  return (
    <div className="crest-wrap">
      <div className="crest-shake-container" id="crestShake" ref={crestShakeRef}>
        <svg
          className="crest-svg"
          id="crestSvg"
          viewBox="0 0 240 242"
          xmlns="http://www.w3.org/2000/svg"
        >
          <line
            x1="26"
            y1="226"
            x2="214"
            y2="226"
            stroke="#DDD5C3"
            strokeWidth="2"
            strokeLinecap="round"
          />

          <g
            className="crest-click-area"
            id="crestArea"
            ref={crestAreaRef}
            role="button"
            tabIndex={0}
            aria-label="Celebrate 2027 with fireworks and hearts"
            onClick={celebrateCrest}
            onKeyDown={handleCrestKeyDown}
          >
            <ellipse
              className="crest-focus-ring"
              cx="120"
              cy="112"
              rx="88"
              ry="88"
              fill="none"
              stroke="#C6973B"
              strokeWidth="2"
              strokeDasharray="5 5"
            />

            <g
              id="crestSpin"
              ref={crestSpinRef}
              style={{
                transformOrigin: '120px 102px',
                willChange: 'transform',
              }}
            >
              <g
                stroke="#C6973B"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.65"
              >
                <line x1="120" y1="12" x2="120" y2="28" />
                <line x1="120" y1="176" x2="120" y2="190" />
                <line x1="36" y1="102" x2="52" y2="102" />
                <line x1="188" y1="102" x2="204" y2="102" />
                <line x1="60" y1="42" x2="72" y2="54" />
                <line x1="180" y1="42" x2="168" y2="54" />
                <line x1="60" y1="162" x2="72" y2="150" />
                <line x1="180" y1="162" x2="168" y2="150" />
              </g>

              <circle
                cx="120"
                cy="102"
                r="66"
                fill="#1B2A4A"
                stroke="#C6973B"
                strokeWidth="3.5"
              />
              <circle
                cx="120"
                cy="102"
                r="57"
                fill="none"
                stroke="#EAD196"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
            </g>

            <text
              x="120"
              y="92"
              textAnchor="middle"
              fill="#EAD196"
              fontFamily="Quicksand, sans-serif"
              fontWeight="700"
              fontSize="11"
              letterSpacing="2.8"
            >
              HELLO
            </text>
            <text
              x="120"
              y="121"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Dancing Script, cursive"
              fontWeight="700"
              fontSize="36"
            >
              2027
            </text>

            <path
              className="twinkle"
              style={{ '--d': '0s' } as CSSProperties}
              d="M62 28 L64.5 34 L70.5 36.5 L64.5 39 L62 45 L59.5 39 L53.5 36.5 L59.5 34 Z"
              fill="#C6973B"
            />
            <path
              className="twinkle"
              style={{ '--d': '0.6s' } as CSSProperties}
              d="M180 26 L182 31 L187 33 L182 35 L180 40 L178 35 L173 33 L178 31 Z"
              fill="#D46A7E"
            />
            <path
              className="twinkle"
              style={{ '--d': '1.1s' } as CSSProperties}
              d="M40 136 L42 141 L47 143 L42 145 L40 150 L38 145 L33 143 L38 141 Z"
              fill="#D46A7E"
            />
            <path
              className="twinkle"
              style={{ '--d': '0.4s' } as CSSProperties}
              d="M200 138 L202.5 144 L208.5 146.5 L202.5 149 L200 155 L197.5 149 L191.5 146.5 L197.5 144 Z"
              fill="#C6973B"
            />
            <circle
              className="twinkle"
              style={{ '--d': '0.8s' } as CSSProperties}
              cx="120"
              cy="24"
              r="3"
              fill="#EAD196"
            />
          </g>

          <g
            ref={(el) => {
              giftRefs.current[0] = el;
            }}
            className="tree-gift"
            role="button"
            tabIndex={0}
            aria-label="Gift 1"
            onClick={(e) => triggerGiftBoink(e, 0)}
            onKeyDown={(e) => handleGiftKeyDown(e, 0)}
          >
            <rect
              className="gift-body"
              x="46"
              y="194"
              width="38"
              height="32"
              rx="3"
              fill="#1B2A4A"
            />
            <rect x="61" y="194" width="8" height="32" fill="#EAD196" />
            <rect x="46" y="206" width="38" height="7" fill="#EAD196" />
            <rect
              className="gift-lid"
              x="44"
              y="188"
              width="42"
              height="8"
              rx="2"
              fill="#111C33"
            />
          </g>

          <g
            ref={(el) => {
              giftRefs.current[1] = el;
            }}
            className="tree-gift"
            role="button"
            tabIndex={0}
            aria-label="Gift 2"
            onClick={(e) => triggerGiftBoink(e, 1)}
            onKeyDown={(e) => handleGiftKeyDown(e, 1)}
          >
            <rect
              className="gift-body"
              x="102"
              y="200"
              width="34"
              height="26"
              rx="3"
              fill="#C6973B"
            />
            <rect x="115" y="200" width="8" height="26" fill="#FFFFFF" />
            <rect
              className="gift-lid"
              x="100"
              y="194"
              width="38"
              height="8"
              rx="2"
              fill="#9B7426"
            />
          </g>

          <g
            ref={(el) => {
              giftRefs.current[2] = el;
            }}
            className="tree-gift"
            role="button"
            tabIndex={0}
            aria-label="Gift 3"
            onClick={(e) => triggerGiftBoink(e, 2)}
            onKeyDown={(e) => handleGiftKeyDown(e, 2)}
          >
            <rect
              className="gift-body"
              x="154"
              y="190"
              width="40"
              height="36"
              rx="3"
              fill="#2D416B"
            />
            <rect x="170" y="190" width="8" height="36" fill="#C6973B" />
            <rect x="154" y="204" width="40" height="7" fill="#C6973B" />
            <rect
              className="gift-lid"
              x="152"
              y="184"
              width="44"
              height="8"
              rx="2"
              fill="#1E2D4D"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}
