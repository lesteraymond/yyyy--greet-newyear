import { playFireworkPop } from './audio';

export type FireworkShape = 'heart' | 'star' | 'burst';

export interface SpawnDebrisFn {
  (
    x: number,
    y: number,
    color: string,
    isHeart: boolean,
    isRound: boolean,
    size: number
  ): void;
}

const SPARK_COLORS = [
  '#C6973B',
  '#EAD196',
  '#1B2A4A',
  '#D46A7E',
  '#E88FA0',
  '#435578',
  '#FFFFFF',
] as const;

export function launchFireworkAt(
  burstLayer: HTMLElement | null,
  cx: number,
  cy: number,
  count = 20,
  includeHearts = true,
  forcedShape: FireworkShape | null = null,
  onSpawnDebris?: SpawnDebrisFn
): void {
  if (!burstLayer) return;

  const shapes: FireworkShape[] = ['heart', 'star', 'burst'];
  const shape: FireworkShape =
    forcedShape ?? shapes[Math.floor(Math.random() * shapes.length)] ?? 'burst';

  const core = document.createElement('span');
  core.className = 'spark-core';
  core.style.left = `${cx}px`;
  core.style.top = `${cy}px`;
  burstLayer.appendChild(core);
  if (core.animate) {
    const coreAnim = core.animate(
      [
        { opacity: 0.95, transform: 'translate(-50%, -50%) scale(0.6)' },
        { opacity: 0, transform: 'translate(-50%, -50%) scale(4.2)' },
      ],
      { duration: 480, easing: 'ease-out', fill: 'forwards' }
    );
    coreAnim.onfinish = () => core.remove();
  } else {
    core.remove();
  }

  const total =
    shape === 'heart' ? Math.max(count, 22) : shape === 'star' ? 20 : count;

  for (let i = 0; i < total; i++) {
    let dx = 0;
    let dy = 0;
    let isHeart = false;

    if (shape === 'heart') {
      const t = (Math.PI * 2 * i) / total;
      const scale = 5.4 + Math.random() * 1.2;
      dx = 16 * Math.pow(Math.sin(t), 3) * scale;
      dy =
        -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        ) *
          scale +
        10;
      isHeart = includeHearts && i % 2 === 0;
    } else if (shape === 'star') {
      const angle = (Math.PI * 2 * i) / total - Math.PI / 2;
      const isTip = i % 2 === 0;
      const dist = (isTip ? 102 : 46) + Math.random() * 14;
      dx = Math.cos(angle) * dist;
      dy = Math.sin(angle) * dist + 14;
      isHeart = includeHearts && isTip && i % 4 === 0;
    } else {
      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.28;
      const dist =
        (includeHearts ? 62 : 44) + Math.random() * (includeHearts ? 88 : 62);
      dx = Math.cos(angle) * dist;
      dy = Math.sin(angle) * dist + 22;
      isHeart = includeHearts && i % 3 === 0;
    }

    const el = document.createElement('span');
    const color = SPARK_COLORS[i % SPARK_COLORS.length] ?? '#C6973B';
    const dur = 860 + Math.random() * 520;

    el.style.left = `${cx}px`;
    el.style.top = `${cy}px`;

    const isRound = i % 2 === 0;
    const debrisSize = isHeart
      ? 9 + Math.random() * 5
      : 4.5 + Math.random() * 4.5;
    const debrisColor = isHeart
      ? i % 6 === 0
        ? '#D46A7E'
        : '#C6973B'
      : shape === 'heart'
        ? i % 2 === 0
          ? '#D46A7E'
          : '#E88FA0'
        : color;

    if (isHeart) {
      el.className = 'heart-burst';
      el.textContent = i % 6 === 0 ? '♥' : '♡';
      el.style.fontSize = `${12 + Math.random() * 7}px`;
      el.style.color = debrisColor;
    } else {
      el.className = 'spark-dot';
      el.style.width = `${debrisSize}px`;
      el.style.height = `${debrisSize}px`;
      el.style.borderRadius = isRound ? '50%' : '2px';
      el.style.backgroundColor = debrisColor;
      el.style.color = shape === 'heart' ? '#D46A7E' : color;
      if (color === '#FFFFFF' && shape !== 'heart') {
        el.style.border = '1px solid #C6973B';
      }
    }
    burstLayer.appendChild(el);

    if (el.animate) {
      const anim = el.animate(
        [
          {
            opacity: 1,
            transform: 'translate(-50%, -50%) scale(0.5) rotate(0deg)',
          },
          {
            opacity: 1,
            transform: `translate(calc(-50% + ${dx * 0.72}px), calc(-50% + ${dy * 0.68}px)) scale(1.18) rotate(${isHeart ? 12 : 110}deg)`,
            offset: 0.45,
          },
          {
            opacity: 0.9,
            transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.85) rotate(${isHeart ? -12 : 220}deg)`,
          },
        ],
        { duration: dur, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' }
      );
      anim.onfinish = () => {
        el.remove();
        if ((i % 2 === 0 || isHeart) && onSpawnDebris) {
          onSpawnDebris(cx + dx, cy + dy, debrisColor, isHeart, isRound, debrisSize);
        }
      };
    } else {
      el.remove();
    }
  }
}

export interface LaunchRocketOptions {
  burstLayer: HTMLElement | null;
  targetX: number;
  targetY: number;
  playSound?: boolean;
  originX?: number | null;
  originY?: number | null;
  onSpawnDebris?: SpawnDebrisFn;
}

export function launchRocket({
  burstLayer,
  targetX,
  targetY,
  playSound = false,
  originX = null,
  originY = null,
  onSpawnDebris,
}: LaunchRocketOptions): void {
  if (!burstLayer) return;

  const startX = originX !== null ? originX : targetX + (Math.random() - 0.5) * 32;
  const startY = originY !== null ? originY : window.innerHeight + 12;
  const dx = targetX - startX;
  const dy = targetY - startY;
  const angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
  const dur = 520 + Math.random() * 240;

  const rocket = document.createElement('span');
  rocket.className = 'firework-rocket';
  rocket.style.left = `${startX}px`;
  rocket.style.top = `${startY}px`;
  burstLayer.appendChild(rocket);

  let lastTrailTime = 0;
  const trailStart = performance.now();
  const spawnTrail = (now: number) => {
    const t = (now - trailStart) / dur;
    if (t >= 0.94) return;
    if (now - lastTrailTime >= 36) {
      lastTrailTime = now;
      const eased = 1 - Math.pow(1 - t, 2.2);
      const curX = startX + dx * eased;
      const curY = startY + dy * eased;

      const puff = document.createElement('span');
      const puffSize = 7 + Math.random() * 7;
      puff.className = 'smoke-puff';
      puff.style.width = `${puffSize}px`;
      puff.style.height = `${puffSize}px`;
      puff.style.left = `${curX + (Math.random() - 0.5) * 4}px`;
      puff.style.top = `${curY + (Math.random() - 0.5) * 4}px`;
      burstLayer.appendChild(puff);
      if (puff.animate) {
        const pAnim = puff.animate(
          [
            { opacity: 0.65, transform: 'translate(-50%, -50%) scale(0.55)' },
            {
              opacity: 0.35,
              transform: `translate(calc(-50% + ${(Math.random() - 0.5) * 14}px), calc(-50% + ${6 + Math.random() * 10}px)) scale(1.6)`,
              offset: 0.5,
            },
            {
              opacity: 0,
              transform: `translate(calc(-50% + ${(Math.random() - 0.5) * 22}px), calc(-50% + ${14 + Math.random() * 16}px)) scale(2.4)`,
            },
          ],
          {
            duration: 680 + Math.random() * 260,
            easing: 'ease-out',
            fill: 'forwards',
          }
        );
        pAnim.onfinish = () => puff.remove();
      } else {
        puff.remove();
      }

      const ember = document.createElement('span');
      ember.className = 'fuse-spark';
      ember.style.left = `${curX}px`;
      ember.style.top = `${curY}px`;
      burstLayer.appendChild(ember);
      if (ember.animate) {
        const eDx = (Math.random() - 0.5) * 20;
        const eDy = 10 + Math.random() * 18;
        const eAnim = ember.animate(
          [
            { opacity: 1, transform: 'translate(-50%, -50%) scale(1.1)' },
            {
              opacity: 0,
              transform: `translate(calc(-50% + ${eDx}px), calc(-50% + ${eDy}px)) scale(0.3)`,
            },
          ],
          {
            duration: 240 + Math.random() * 160,
            easing: 'ease-out',
            fill: 'forwards',
          }
        );
        eAnim.onfinish = () => ember.remove();
      } else {
        ember.remove();
      }
    }
    requestAnimationFrame(spawnTrail);
  };
  requestAnimationFrame(spawnTrail);

  const finish = () => {
    rocket.remove();
    if (playSound) playFireworkPop();
    launchFireworkAt(burstLayer, targetX, targetY, 22, true, null, onSpawnDebris);
  };

  if (rocket.animate) {
    const anim = rocket.animate(
      [
        {
          opacity: 1,
          transform: `translate(-50%, -50%) rotate(${angle}deg) scaleY(1)`,
        },
        {
          opacity: 0.95,
          transform: `translate(calc(-50% + ${dx * 0.85}px), calc(-50% + ${dy * 0.85}px)) rotate(${angle}deg) scaleY(1.25)`,
          offset: 0.82,
        },
        {
          opacity: 0,
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${angle}deg) scaleY(0.4)`,
        },
      ],
      { duration: dur, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'forwards' }
    );
    anim.onfinish = finish;
  } else {
    finish();
  }
}
