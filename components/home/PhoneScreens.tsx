'use client';

import type { ReactNode } from 'react';
import { Logo, play } from './LaptopScreen';
import { useTick } from './scene-hooks';

const SECONDS = 9;
const CARDS = [
  [12, 281.6],
  [201.5, 281.6],
  [201.5, 540.3],
];
const OFFERS = [241.4, 366.6];

const CHECK = (
  <svg viewBox="0 0 24 24" className="size-[1.15em]" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
    <path d="m6 12.5 4 4 8-9" />
  </svg>
);

function Screen({ side, children }: { side: 'left' | 'right'; children: ReactNode }) {
  const turn = useTick(SECONDS * 1000);
  return (
    <div
      key={turn}
      aria-hidden
      dir="ltr"
      className={`phone-screen phone-screen-${side} pointer-events-none select-none font-bold`}
      style={play('laptop-out', SECONDS - 0.5, 0.4, 'ease')}
    >
      {children}
    </div>
  );
}

function Tap({ x, y, at }: { x: number; y: number; at: number }) {
  return (
    <i
      className="absolute size-14 rounded-full bg-ink"
      style={{ left: x - 28, top: y - 28, ...play('phone-tap', at, 0.6, 'ease-out') }}
    />
  );
}

export function CrosslistPhone() {
  return (
    <Screen side="left">
      {CARDS.map(([x, y], i) => (
        <div key={i} className="absolute flex gap-1" style={{ left: x + 98.5, top: y + 7 }}>
          <span className="grid size-[22px] place-items-center rounded-md bg-white" style={play('laptop-pop', 2.5 + i * 0.6, 0.35)}>
            <Logo brand="ebay" size={11.5} />
          </span>
          <span style={play('laptop-pop', 2.3 + i * 0.6, 0.35)}>
            <Logo brand="depop" size={22} />
          </span>
        </div>
      ))}
      <div
        className="absolute left-3 top-[694px] grid h-[50px] w-[369px] place-items-center overflow-hidden rounded-[14px] bg-[#0b6b49] text-base text-white"
        style={play('laptop-fade', 1.5, 0.2, 'ease')}
      >
        <i className="absolute inset-0" style={play('laptop-out', 4.3, 0.25, 'ease')}>
          <i className="absolute inset-0 origin-left bg-white/20" style={play('laptop-grow-x', 1.6, 2.6, 'linear')} />
        </i>
        <span className="col-start-1 row-start-1" style={play('laptop-out', 4.3, 0.25, 'ease')}>
          Crosslisting 3 items
        </span>
        <span className="col-start-1 row-start-1 flex items-center gap-1.5" style={play('laptop-rise', 4.45)}>
          {CHECK}
          Crosslisted to 2 shops
        </span>
      </div>
      <Tap x={196} y={719} at={1.1} />
    </Screen>
  );
}

export function OffersPhone() {
  return (
    <Screen side="right">
      {OFFERS.map((y, i) => (
        <div key={y}>
          <div
            className="absolute left-[101px] flex h-[34px] w-[267px] items-center bg-white"
            style={{ top: y, ...play('laptop-fade', 1.5 + i * 2.4, 0.2, 'ease') }}
          >
            <span className="flex h-full items-center gap-1.5 rounded-full bg-[#dff3ea] px-3.5 text-[13px] text-[#0a7a4f]">
              {CHECK}
              Accepted
            </span>
          </div>
          <Tap x={143} y={y + 17} at={1.1 + i * 2.4} />
        </div>
      ))}
    </Screen>
  );
}
