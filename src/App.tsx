import { useCallback, useEffect, useRef, useState } from 'react';
import { DebrisCanvas } from './components/DebrisCanvas';
import type { DebrisCanvasHandle } from './components/DebrisCanvas';
import { EnvelopeOverlay } from './components/EnvelopeOverlay';
import { HorizonBank } from './components/HorizonBank';
import { FlutesIcon, SparkleStarIcon, TitleFireworkIcon } from './components/Icons';
import { NewYearCrest } from './components/NewYearCrest';
import { SparkleLayer } from './components/SparkleLayer';
import {
  playCloseChime,
  playOpenChime,
  startMelody,
  stopMelody,
  unlockAudio,
} from './utils/audio';
import { launchFireworkAt, launchRocket } from './utils/fireworks';
import './styles/newyear.css';

export function App() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  const burstLayerRef = useRef<HTMLDivElement | null>(null);
  const debrisCanvasRef = useRef<DebrisCanvasHandle | null>(null);
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    const events = ['pointerdown', 'touchstart', 'keydown', 'click'] as const;
    events.forEach((evt) => {
      document.addEventListener(evt, unlockAudio, { once: true, passive: true });
    });
    return () => {
      events.forEach((evt) => {
        document.removeEventListener(evt, unlockAudio);
      });
    };
  }, []);

  const handleSpawnDebris = useCallback(
    (
      x: number,
      y: number,
      color: string,
      isHeart: boolean,
      isRound: boolean,
      size: number
    ) => {
      debrisCanvasRef.current?.spawnFallingDebris(
        x,
        y,
        color,
        isHeart,
        isRound,
        size
      );
    },
    []
  );

  const handleLaunchSparks = useCallback(
    (cx: number, cy: number) => {
      launchFireworkAt(
        burstLayerRef.current,
        cx,
        cy,
        24,
        true,
        null,
        handleSpawnDebris
      );
    },
    [handleSpawnDebris]
  );

  const handleLaunchRocket = useCallback(
    (
      targetX: number,
      targetY: number,
      playSound = false,
      originX: number | null = null,
      originY: number | null = null
    ) => {
      launchRocket({
        burstLayer: burstLayerRef.current,
        targetX,
        targetY,
        playSound,
        originX,
        originY,
        onSpawnDebris: handleSpawnDebris,
      });
    },
    [handleSpawnDebris]
  );

  useEffect(() => {
    const handleSkyClick = (e: MouseEvent) => {
      if (isOpenRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('#crestArea, .tree-gift, #openBtn, .overlay')) return;
      handleLaunchRocket(e.clientX, e.clientY, true);
    };
    document.addEventListener('click', handleSkyClick);
    return () => document.removeEventListener('click', handleSkyClick);
  }, [handleLaunchRocket]);

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout>;
    const scheduleAmbientFirework = () => {
      const delay = 1800 + Math.random() * 1900;
      timerId = setTimeout(() => {
        if (!document.hidden && !isOpenRef.current) {
          const x = window.innerWidth * (0.14 + Math.random() * 0.72);
          const y = window.innerHeight * (0.14 + Math.random() * 0.28);
          handleLaunchRocket(x, y, false);
        }
        scheduleAmbientFirework();
      }, delay);
    };
    scheduleAmbientFirework();
    return () => clearTimeout(timerId);
  }, [handleLaunchRocket]);

  const openEnvelope = useCallback(() => {
    setHasOpened(true);
    setIsOpen(true);
    isOpenRef.current = true;
    playOpenChime();
    startMelody(() => isOpenRef.current);
  }, []);

  const closeEnvelope = useCallback(() => {
    if (!isOpenRef.current) return;
    setIsOpen(false);
    isOpenRef.current = false;
    stopMelody();
    playCloseChime();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpenRef.current) {
        closeEnvelope();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [closeEnvelope]);

  useEffect(() => stopMelody, []);

  return (
    <>
      <SparkleLayer />
      <div
        className="burst-layer"
        id="burstLayer"
        ref={burstLayerRef}
        aria-hidden="true"
      />
      <HorizonBank />
      <DebrisCanvas ref={debrisCanvasRef} />

      <main>
        <h1>
          Happy New Year, Yanna{' '}
          <span className="title-icon" aria-hidden="true">
            <TitleFireworkIcon />
          </span>
        </h1>
        <p className="subtitle">
          Tap the sky or 2027 crest for fireworks &amp; hearts.
        </p>

        <NewYearCrest
          isOpen={isOpen}
          onLaunchSparks={handleLaunchSparks}
          onLaunchRocket={handleLaunchRocket}
        />

        <div className="gift-emoji" id="giftEmoji" aria-hidden="true">
          {hasOpened ? <SparkleStarIcon /> : <FlutesIcon />}
        </div>

        <button
          type="button"
          className="primary-btn"
          id="openBtn"
          onClick={openEnvelope}
        >
          Open your letter
        </button>
      </main>

      <EnvelopeOverlay
        isOpen={isOpen}
        onClose={closeEnvelope}
        onLaunchRocket={handleLaunchRocket}
      />
    </>
  );
}

export default App;
