import type { MouseEvent } from 'react';
import { useEffect, useRef } from 'react';
import { CardFireworkIcon, CardFlutesIcon, CardHeartIcon } from './Icons';

interface EnvelopeOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchRocket: (targetX: number, targetY: number, playSound: boolean) => void;
}

export function EnvelopeOverlay({
  isOpen,
  onClose,
  onLaunchRocket,
}: EnvelopeOverlayProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const envelopeRef = useRef<HTMLDivElement | null>(null);
  const cardSlotRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const envFlapRef = useRef<HTMLDivElement | null>(null);
  const waxSealRef = useRef<HTMLDivElement | null>(null);
  const cardCloseXRef = useRef<HTMLButtonElement | null>(null);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const hasMountedOpenRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  useEffect(() => {
    const overlay = overlayRef.current;
    const envelope = envelopeRef.current;
    const cardSlot = cardSlotRef.current;
    const card = cardRef.current;
    const envFlap = envFlapRef.current;
    const waxSeal = waxSealRef.current;
    const cardCloseX = cardCloseXRef.current;

    if (
      !overlay ||
      !envelope ||
      !cardSlot ||
      !card ||
      !envFlap ||
      !waxSeal ||
      !cardCloseX
    ) {
      return;
    }

    clearTimers();

    if (isOpen) {
      hasMountedOpenRef.current = true;
      cardCloseX.classList.remove('show');
      cardSlot.classList.remove('lifted');
      card.classList.remove('slide-in', 'slide-out', 'settled');
      envFlap.classList.remove('flipped', 'behind');
      envelope.classList.remove('shifted-down');
      waxSeal.classList.remove('hidden');
      void envelope.offsetWidth;

      overlay.classList.add('show');

      [0.2, 0.5, 0.8].forEach((pos, idx) => {
        timersRef.current.push(
          setTimeout(() => {
            const x = window.innerWidth * pos;
            const y = window.innerHeight * (0.14 + Math.random() * 0.18);
            onLaunchRocket(x, y, true);
          }, idx * 240)
        );
      });

      waxSeal.classList.add('hidden');

      timersRef.current.push(
        setTimeout(() => {
          envFlap.classList.add('flipped');
        }, 200)
      );

      timersRef.current.push(
        setTimeout(() => {
          envFlap.classList.add('behind');
        }, 660)
      );

      timersRef.current.push(
        setTimeout(() => {
          envelope.classList.add('shifted-down');
          card.classList.add('slide-out');
        }, 680)
      );

      timersRef.current.push(
        setTimeout(() => {
          cardSlot.classList.add('lifted');
          card.classList.remove('slide-out');
          card.classList.add('settled');
        }, 2480)
      );

      timersRef.current.push(
        setTimeout(() => {
          cardCloseX.classList.add('show');
        }, 2700)
      );
    } else if (hasMountedOpenRef.current) {
      cardCloseX.classList.remove('show');

      cardSlot.classList.remove('lifted');
      card.classList.remove('settled', 'slide-out');
      void card.offsetWidth;
      card.classList.add('slide-in');

      timersRef.current.push(
        setTimeout(() => {
          envelope.classList.remove('shifted-down');
          envFlap.classList.remove('behind');
          envFlap.classList.remove('flipped');
        }, 1620)
      );

      timersRef.current.push(
        setTimeout(() => {
          waxSeal.classList.remove('hidden');
        }, 2100)
      );

      timersRef.current.push(
        setTimeout(() => {
          overlay.classList.remove('show');
          card.classList.remove('slide-in');
        }, 2320)
      );
    }

    return clearTimers;
  }, [isOpen, onLaunchRocket]);

  const handleCardClick = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('#cardCloseX')) return;
    onLaunchRocket(e.clientX, Math.min(e.clientY, window.innerHeight * 0.55), true);
  };

  const handleOverlayClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === overlayRef.current) onClose();
  };

  return (
    <div
      className="overlay"
      id="overlay"
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="New Year letter"
      onClick={handleOverlayClick}
    >
      <div className="envelope" id="envelope" ref={envelopeRef}>
        <div className="env-back" />

        <div className="card-slot" id="cardSlot" ref={cardSlotRef}>
          <div className="card" id="card" ref={cardRef} onClick={handleCardClick}>
            <div className="card-sticky-top">
              <div className="card-header-bar">
                <button
                  type="button"
                  className="card-close-x"
                  id="cardCloseX"
                  ref={cardCloseXRef}
                  aria-label="Close letter"
                  onClick={onClose}
                >
                  &times;
                </button>
              </div>
              <div className="card-emojis" aria-hidden="true">
                <CardFireworkIcon />
                <CardHeartIcon />
                <CardFlutesIcon />
              </div>
              <h2 className="card-title">Happy New Year</h2>
            </div>
            <div id="cardBody">
              <p>Hi Yanna,</p>
              <p>
                Happy New Year! Welcome to 2027! Sana masaya at maganda ang
                simula ng bagong taon mo.
              </p>
              <p>
                Salamat sa lahat ng memories at moments natin nitong nakaraang
                taon. Kahit ano man ang mangyari ngayong 2027, gusto kong
                malaman mo na nandito lang ako palagi para sa&apos;yo&mdash;at
                never mawawala yung feelings ko para sayo (AAAAAAAAAAACK).
              </p>
              <p>
                Wishing you good health, peace of mind, and maraming-maraming
                blessings ngayong taon. Deserve mo lahat ng magagandang bagay!
              </p>
              <p>Happy New Year ulit, Yanna!</p>
              <p className="sign">
                From,
                <br />
                Raymond
              </p>
            </div>
          </div>
        </div>

        <div className="pocket" />

        <div className="env-flap-wrap" id="envFlap" ref={envFlapRef}>
          <div className="env-flap" />
        </div>

        <div
          className="wax-seal"
          id="waxSeal"
          ref={waxSealRef}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
