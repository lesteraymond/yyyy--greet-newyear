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
                happy new year! 2027 naaa! i hope masaya and maganda ang simula
                ng new year mo.
              </p>
              <p>
                naging part ka talaga ng 2026 ko kahit never tayo nag-usap
                buong year, and sana (sure) maging part ka pa rin ng 2027,
                2028, 2029 idk basta kung hanggang kelan.
              </p>
              <p>hindi talaga ako sanay magpogi typingnoh? huhu parang bata magtype e.</p>
              <p>
                mag 2 years na pala kitang crush.... and counting.
                <br />
                nahulog ako sa kanal nung 7 years old ako e.
              </p>
              <p>
                basta piliin mo ung mga sasamahan mo ha, wag ka basta basta
                sasama kung kani-kanino, iwasan mo ung mga tao na negative lang
                ung binibigay sayo.
              </p>
              <p>ano pa ba wala na ata ayy hindi pa pala ako enrolled baka sa 4 na.</p>
              <p>
                wala na ata umm ayy eto baka isipin mo na nakikifan ako kila
                olivia rodrigo and ariana grande kasi fan ka din nila ah (para
                same eka) umm matagal na ako fan nila like kay ariana is since
                2014 pa.
              </p>
              <p>
                to be loved is to be seen daw eka kaya may mga bagay or tao na
                everytime na nakikita or naririnig ko is ikaw agad naaalala ko
                like salamin ni hanni pham same kasi kayo ng type pero di naman
                fully same.
              </p>
              <p>
                minsan natatakot ako na baka concept lang ng wedding ung gusto
                ko like di ba may mga tao na nagsasabi na &quot;ayy gusto ko na
                ikasal or ano kaya feeling ng ikasal?&quot; yan pero di ko naman
                sinasabi na gusto ko na agad magpakasal sayo ha, tignan mo
                napunta sa kasal ung letter.
              </p>
              <p>ang gulo ko talaga magtype kahit kelan haha</p>
              <p>penge mango graham (kahit hindi tayo close)</p>
              <p>nakakainis ung nagpapaingay ng motorcycle samin ang ingay sakit sa tenga.</p>
              <p>kung saan saan na napunta letter ah.</p>
              <p>
                nawweirduhan ka ba sakin? or naccreepyhan? okay lang ba iask
                sayo yun? alam ko naman boundaries ko, limits ko pati tama and
                mali kaya never kita kinulit or ginulo.
              </p>
              <p>last na talaga.</p>
              <p>
                wishing you good health, peace of mind, and maraming-maraming
                blessings ngayong taon.
              </p>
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
