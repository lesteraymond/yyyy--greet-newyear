import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

interface DebrisPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  rot: number;
  vRot: number;
  swayPhase: number;
  swaySpeed: number;
  color: string;
  isHeart: boolean;
  isRound: boolean;
  size: number;
  alpha: number;
}

export interface DebrisCanvasHandle {
  spawnFallingDebris: (
    x: number,
    y: number,
    color: string,
    isHeart: boolean,
    isRound: boolean,
    size: number
  ) => void;
}

const COL_WIDTH = 10;
const LEGACY_STORAGE_KEY = 'newyear-debris-pile';
const STORAGE_KEY = 'newyear-debris-pile-v2';

interface SavedDebrisPiece {
  xr: number;
  yb: number;
  rot: number;
  color: string;
  isHeart: boolean;
  isRound: boolean;
  size: number;
  alpha: number;
}

interface SavedPile {
  heights: number[];
  pieces: SavedDebrisPiece[];
}

function savePile(heights: number[], settled: DebrisPiece[]): void {
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  const payload: SavedPile = {
    heights: heights.map((v) => Math.round(v * 100) / 100),
    pieces: settled.map((p) => ({
      xr: Math.round((p.x / w) * 10000) / 10000,
      yb: Math.round((h - p.y) * 100) / 100,
      rot: Math.round(p.rot * 1000) / 1000,
      color: p.color,
      isHeart: p.isHeart,
      isRound: p.isRound,
      size: Math.round(p.size * 100) / 100,
      alpha: Math.round(p.alpha * 1000) / 1000,
    })),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
  }
}

function loadPile(cols: number): { heights: number[]; pieces: DebrisPiece[] } | null {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedPile>;
    if (!Array.isArray(parsed.pieces) || !Array.isArray(parsed.heights)) {
      return null;
    }

    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const heights = new Array<number>(cols).fill(0);
    const savedLen = parsed.heights.length;
    if (savedLen > 0) {
      for (let i = 0; i < cols; i++) {
        const idx = Math.min(savedLen - 1, Math.floor((i / cols) * savedLen));
        const val = parsed.heights[idx];
        heights[i] = typeof val === 'number' && Number.isFinite(val) ? val : 0;
      }
    }

    const pieces: DebrisPiece[] = parsed.pieces
      .filter(
        (p): p is SavedDebrisPiece =>
          p !== null &&
          typeof p === 'object' &&
          typeof p.xr === 'number' &&
          typeof p.yb === 'number' &&
          typeof p.rot === 'number' &&
          typeof p.color === 'string' &&
          typeof p.isHeart === 'boolean' &&
          typeof p.isRound === 'boolean' &&
          typeof p.size === 'number' &&
          typeof p.alpha === 'number'
      )
      .map((p) => ({
        x: p.xr * w,
        y: h - p.yb,
        vx: 0,
        vy: 0,
        gravity: 0,
        rot: p.rot,
        vRot: 0,
        swayPhase: 0,
        swaySpeed: 0,
        color: p.color,
        isHeart: p.isHeart,
        isRound: p.isRound,
        size: p.size,
        alpha: p.alpha,
      }));

    return { heights, pieces };
  } catch {
    return null;
  }
}

function getGroundY(x: number): number {
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  const ratio = Math.max(0, Math.min(1, x / w));
  const hillOffset =
    Math.sin(ratio * Math.PI * 3) * 4 + Math.cos(ratio * Math.PI * 2) * 3;
  return h - 10 + hillOffset;
}

function drawDebrisPiece(ctx: CanvasRenderingContext2D, p: DebrisPiece): void {
  if (p.isRound && !p.isHeart) {
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
    ctx.fill();
    if (p.color === '#FFFFFF') {
      ctx.strokeStyle = 'rgba(198, 151, 59, 0.55)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
    return;
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.fillStyle = p.color;
  ctx.globalAlpha = p.alpha;
  if (p.isHeart) {
    const s = p.size * 0.55;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.55);
    ctx.bezierCurveTo(-s * 1.1, -s * 0.2, -s * 0.65, -s * 1.05, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 0.65, -s * 1.05, s * 1.1, -s * 0.2, 0, s * 0.55);
    ctx.fill();
  } else {
    ctx.fillRect(-p.size * 0.5, -p.size * 0.38, p.size, p.size * 0.76);
  }
  if (p.color === '#FFFFFF') {
    ctx.strokeStyle = 'rgba(198, 151, 59, 0.55)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  ctx.restore();
}

export const DebrisCanvas = forwardRef<DebrisCanvasHandle>(
  function DebrisCanvas(_props, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const settledCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const heightsRef = useRef<number[]>([]);
    const settledRef = useRef<DebrisPiece[]>([]);
    const fallingRef = useRef<DebrisPiece[]>([]);
    const loopActiveRef = useRef(false);
    const rafIdRef = useRef<number | null>(null);
    const dirtyRef = useRef(false);
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const prevSizeRef = useRef({ w: 0, h: 0, dpr: 1 });

    const ensureSettledCanvas = () => {
      if (!settledCanvasRef.current) {
        settledCanvasRef.current = document.createElement('canvas');
      }
      return settledCanvasRef.current;
    };

    const flushSave = () => {
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (!dirtyRef.current) return;
      dirtyRef.current = false;
      savePile(heightsRef.current, settledRef.current);
    };

    const scheduleSave = () => {
      dirtyRef.current = true;
      if (saveTimerRef.current !== null) return;
      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        if (!dirtyRef.current) return;
        dirtyRef.current = false;
        savePile(heightsRef.current, settledRef.current);
      }, 1500);
    };

    const rebuildSettledCache = () => {
      const cache = ensureSettledCanvas();
      const ctx = cache.getContext('2d');
      if (!ctx) return;
      const { w, h, dpr } = prevSizeRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const piece of settledRef.current) {
        drawDebrisPiece(ctx, piece);
      }
      ctx.globalAlpha = 1;
    };

    const redrawSettled = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const cache = settledCanvasRef.current;
      if (!ctx) return;
      const { w, h } = prevSizeRef.current;
      ctx.clearRect(0, 0, w, h);
      if (cache && cache.width > 0 && cache.height > 0) {
        ctx.drawImage(cache, 0, 0, w, h);
      }
    };

    const stepLoop = () => {
      const falling = fallingRef.current;
      if (falling.length === 0) {
        loopActiveRef.current = false;
        rafIdRef.current = null;
        redrawSettled();
        flushSave();
        return;
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!ctx) {
        loopActiveRef.current = false;
        rafIdRef.current = null;
        return;
      }

      const { w, h } = prevSizeRef.current;
      ctx.clearRect(0, 0, w, h);

      const cache = settledCanvasRef.current;
      const cacheCtx = cache?.getContext('2d') ?? null;
      if (cache && cache.width > 0 && cache.height > 0) {
        ctx.drawImage(cache, 0, 0, w, h);
      }

      const settled = settledRef.current;
      const heights = heightsRef.current;
      const maxPile = Math.min(180, Math.max(90, h * 0.25));
      let cacheNeedsRebuild = false;

      for (let i = falling.length - 1; i >= 0; i--) {
        const p = falling[i];
        if (!p) continue;
        p.vy += p.gravity;
        p.vx *= 0.985;
        p.x += p.vx + Math.sin(p.swayPhase) * 0.25;
        p.y += p.vy;
        p.swayPhase += p.swaySpeed;
        p.rot += p.vRot;

        if (p.x < -p.size || p.x > w + p.size) {
          scheduleSave();
          falling.splice(i, 1);
          continue;
        }

        const col = Math.max(
          0,
          Math.min(heights.length - 1, Math.floor(p.x / COL_WIDTH))
        );
        const colHeight = heights[col] ?? 0;
        const groundY = getGroundY(p.x) - colHeight;

        if (p.y >= groundY) {
          let settleCol = col;
          let settleHeight = colHeight;
          const stepThreshold = Math.max(2, p.size * 0.35);

          for (let tries = 0; tries < 6; tries++) {
            const leftH = settleCol > 0 ? (heights[settleCol - 1] ?? Infinity) : Infinity;
            const rightH =
              settleCol < heights.length - 1
                ? (heights[settleCol + 1] ?? Infinity)
                : Infinity;
            const minNeighborH = Math.min(leftH, rightH);
            if (minNeighborH + stepThreshold < settleHeight) {
              if (leftH < rightH) {
                settleCol -= 1;
                settleHeight = leftH;
              } else if (rightH < leftH) {
                settleCol += 1;
                settleHeight = rightH;
              } else {
                settleCol += Math.random() < 0.5 ? -1 : 1;
                settleHeight = heights[settleCol] ?? minNeighborH;
              }
            } else {
              break;
            }
          }

          if (settleCol !== col) {
            p.x = Math.max(
              4,
              Math.min(w - 4, (settleCol + 0.2 + Math.random() * 0.6) * COL_WIDTH)
            );
          }

          const targetGroundY = getGroundY(p.x) - settleHeight;
          p.y = targetGroundY;
          p.alpha = 0.9 + Math.random() * 0.1;
          settled.push(p);

          const bump = p.isHeart
            ? Math.max(1.2, p.size * 0.22)
            : Math.max(0.9, p.size * 0.2);
          if (settleHeight < maxPile) {
            heights[settleCol] = Math.min(maxPile, settleHeight + bump);
          }

          if (settled.length > 2200) {
            settled.splice(0, 220);
            cacheNeedsRebuild = true;
          } else if (cacheCtx) {
            drawDebrisPiece(cacheCtx, p);
          }

          dirtyRef.current = true;
          falling.splice(i, 1);
        } else {
          drawDebrisPiece(ctx, p);
        }
      }

      ctx.globalAlpha = 1;
      if (cacheCtx) cacheCtx.globalAlpha = 1;
      if (cacheNeedsRebuild) {
        rebuildSettledCache();
      }

      rafIdRef.current = requestAnimationFrame(stepLoop);
    };

    const scatterDebrisAt = (
      clientX: number,
      clientY: number,
      radius: number,
      power: number,
      removeChance: number
    ) => {
      const settled = settledRef.current;
      if (settled.length === 0) return;
      const falling = fallingRef.current;
      const heights = heightsRef.current;
      const radiusSq = radius * radius;
      let moved = false;

      for (let i = settled.length - 1; i >= 0; i--) {
        const p = settled[i];
        if (!p) continue;
        const dx = p.x - clientX;
        const dy = p.y - clientY;
        const distSq = dx * dx + dy * dy;
        if (distSq <= radiusSq) {
          const col = Math.max(0, Math.min(heights.length - 1, Math.floor(p.x / COL_WIDTH)));
          const bump = p.isHeart
            ? Math.max(1.2, p.size * 0.22)
            : Math.max(0.9, p.size * 0.2);
          heights[col] = Math.max(0, (heights[col] ?? 0) - bump);
          settled.splice(i, 1);
          if (Math.random() >= removeChance) {
            const dist = Math.sqrt(distSq) || 1;
            const force = (1 - dist / radius) * power;
            p.vx = (dx / dist) * (2.2 + force * 4.5) + (Math.random() - 0.5) * 3.2;
            p.vy = -(3.2 + force * 5.2 + Math.random() * 2.8);
            p.gravity = 0.11 + Math.random() * 0.05;
            p.vRot = (Math.random() - 0.5) * 0.28;
            p.swayPhase = Math.random() * Math.PI * 2;
            p.swaySpeed = 0.06 + Math.random() * 0.06;
            falling.push(p);
          }
          moved = true;
        }
      }

      if (moved) {
        rebuildSettledCache();
        redrawSettled();
        scheduleSave();
        if (falling.length > 0 && !loopActiveRef.current) {
          loopActiveRef.current = true;
          rafIdRef.current = requestAnimationFrame(stepLoop);
        }
      }
    };

    useImperativeHandle(ref, () => ({
      spawnFallingDebris(x, y, color, isHeart, isRound, size) {
        fallingRef.current.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 1.4,
          vy: 0.4 + Math.random() * 1.1,
          gravity: 0.045 + Math.random() * 0.035,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.12,
          swayPhase: Math.random() * Math.PI * 2,
          swaySpeed: 0.05 + Math.random() * 0.06,
          color,
          isHeart,
          isRound,
          size,
          alpha: 0.92,
        });
        if (!loopActiveRef.current) {
          loopActiveRef.current = true;
          rafIdRef.current = requestAnimationFrame(stepLoop);
        }
      },
    }));

    useEffect(() => {
      const resize = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        const prevSize = prevSizeRef.current;

        if (prevSize.w > 0 && prevSize.h > 0 && (prevSize.w !== w || prevSize.h !== h)) {
          for (const p of settledRef.current) {
            p.x = (p.x / prevSize.w) * w;
            p.y = h - (prevSize.h - p.y);
          }
          for (const p of fallingRef.current) {
            p.x = (p.x / prevSize.w) * w;
            p.y = Math.min(h - 10, p.y);
          }
        }
        prevSizeRef.current = { w, h, dpr };

        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const cache = ensureSettledCanvas();
        cache.width = Math.floor(w * dpr);
        cache.height = Math.floor(h * dpr);

        const cols = Math.ceil(w / COL_WIDTH) + 1;
        const prev = heightsRef.current;
        const next = new Array<number>(cols).fill(0);
        if (prev.length > 0) {
          for (let i = 0; i < cols; i++) {
            const idx = Math.min(prev.length - 1, Math.floor((i / cols) * prev.length));
            next[i] = prev[idx] ?? 0;
          }
        }
        heightsRef.current = next;
        rebuildSettledCache();
        redrawSettled();
      };

      resize();
      const restored = loadPile(heightsRef.current.length);
      if (restored) {
        heightsRef.current = restored.heights;
        settledRef.current = restored.pieces;
        rebuildSettledCache();
        redrawSettled();
      }

      const handleVisibilityChange = () => {
        if (document.hidden) flushSave();
      };

      const isBlockedTarget = (target: EventTarget | null) =>
        target instanceof HTMLElement &&
        Boolean(target.closest('.overlay.show, #openBtn, #crestArea, .tree-gift'));

      let pendingWipe: { x: number; y: number } | null = null;
      let wipeRafId: number | null = null;

      const handlePointerDown = (e: PointerEvent) => {
        if (isBlockedTarget(e.target)) return;
        scatterDebrisAt(e.clientX, e.clientY, 52, 1.15, 0.5);
      };

      const handlePointerMove = (e: PointerEvent) => {
        if (e.pointerType === 'mouse' && e.buttons === 0) return;
        if (isBlockedTarget(e.target)) return;
        pendingWipe = { x: e.clientX, y: e.clientY };
        if (wipeRafId === null) {
          wipeRafId = requestAnimationFrame(() => {
            wipeRafId = null;
            if (pendingWipe) {
              const pt = pendingWipe;
              pendingWipe = null;
              scatterDebrisAt(pt.x, pt.y, 44, 0.95, 0.45);
            }
          });
        }
      };

      window.addEventListener('resize', resize);
      window.addEventListener('pagehide', flushSave);
      window.addEventListener('beforeunload', flushSave);
      window.addEventListener('pointerdown', handlePointerDown, { passive: true });
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      document.addEventListener('visibilitychange', handleVisibilityChange);
      return () => {
        flushSave();
        window.removeEventListener('resize', resize);
        window.removeEventListener('pagehide', flushSave);
        window.removeEventListener('beforeunload', flushSave);
        window.removeEventListener('pointerdown', handlePointerDown);
        window.removeEventListener('pointermove', handlePointerMove);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        if (wipeRafId !== null) {
          cancelAnimationFrame(wipeRafId);
        }
        if (rafIdRef.current !== null) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
        loopActiveRef.current = false;
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        className="debris-canvas"
        id="debrisCanvas"
        aria-hidden="true"
      />
    );
  }
);
