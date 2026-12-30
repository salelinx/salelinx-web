'use client';

import type { CSSProperties, ReactNode } from 'react';
import {
  ITEMS,
  ListingCard,
  Logo,
  PICK_AT,
  Photo,
  PickCount,
  Picked,
  Rolling,
  SHOPS,
  ShopCard,
  Stat,
  TARGETS,
  Tick,
  Title,
  Trend,
  play,
} from './LaptopScreen';
import { useTick } from './scene-hooks';

const TURN_MS = 6000;
const TOP_SHOP = 19081;
const PRESS_AT = 1.7;
const POP_AT = 1.95;
const COPY_AT = 2.7;
const COPY_S = 0.9;

function Screen({ side, children }: { side: 'left' | 'right'; children: ReactNode }) {
  const turn = useTick(TURN_MS);
  const second = side === 'right' ? 1 : 0;
  // The phones take turns. Until its first turn the picture underneath shows the finished screen.
  if (turn < second) return null;
  return (
    <div
      key={(turn + second) >> 1}
      aria-hidden
      dir="ltr"
      className={`phone-screen phone-screen-${side} pointer-events-none select-none font-bold`}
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
  const item = ITEMS[0];
  return (
    <Screen side="left">
      <div
        className="absolute inset-x-0 top-[112px] flex h-[628px] flex-col gap-3 bg-white px-3 pb-3 pt-3.5 font-normal"
        style={play('laptop-fade', 0, 0.5, 'ease')}
      >
        <div className="flex h-9 shrink-0 items-center justify-between px-0.5">
          <span className="text-[25px] font-extrabold tracking-tight">Crosslist</span>
          <span
            className="flex h-9 items-center gap-2 rounded-xl bg-[#0b6b49] pl-4 pr-1 text-[14px] font-semibold text-white"
            style={play('laptop-press', PRESS_AT, 0.3)}
          >
            Crosslist
            <PickCount picks={1} />
          </span>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3">
          {ITEMS.slice(0, 4).map((each, i) => (
            <ListingCard key={each.name} item={each} brands={['vinted']}>
              {i === 0 && <Picked at={PICK_AT[0]} />}
            </ListingCard>
          ))}
        </div>
        <div className="absolute inset-0 grid place-items-center bg-[#15151a]/45 px-3" style={play('laptop-fade', POP_AT, 0.35, 'ease')}>
          <div className="w-full rounded-3xl bg-white p-4" style={play('laptop-rise', POP_AT, 0.5)}>
            <Title from="Copying to Depop and eBay" to="Now on Depop and eBay" at={COPY_AT + COPY_S + 0.2} className="mb-3 justify-center text-[21px]" />
            <ShopCard brand="vinted" className="relative flex items-center gap-3.5 p-3">
              <Photo src={item.src} className="size-28 shrink-0 rounded-xl" />
              {TARGETS.map((brand, t) => (
                <Photo
                  key={brand}
                  src={item.src}
                  className="absolute left-3 top-3 z-10 size-28 rounded-xl"
                  style={
                    {
                      // From this photo to the slot in the Depop or eBay card below.
                      '--x': `${t * 174.5 + 13.25}px`,
                      '--y': '240px',
                      ...play('laptop-fly', COPY_AT, COPY_S, 'cubic-bezier(0.45,0,0.25,1)'),
                    } as CSSProperties
                  }
                />
              ))}
              <div className="min-w-0 leading-snug">
                <div className="text-[17px]">{item.name}</div>
                <div className="text-[22px] font-bold">{item.price}</div>
              </div>
            </ShopCard>
            <svg viewBox="0 0 337 44" className="block w-full" fill="none" stroke="#0b6b49" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
              <path d="M168.5 5C168.5 26 81 12 81 34M168.5 5C168.5 26 256 12 256 34" strokeDasharray="2 12" className="laptop-march" />
              <path d="m70 26 11 12 11-12M245 26l11 12 11-12" />
            </svg>
            <div className="grid grid-cols-2 gap-3">
              {TARGETS.map((brand) => (
                <ShopCard key={brand} brand={brand} className="grid place-items-center p-3">
                  <div className="relative size-28 rounded-xl border-2 border-dashed border-black/15">
                    <Tick delay={COPY_AT + COPY_S} className="absolute -right-2 -top-2 z-20" />
                  </div>
                </ShopCard>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Tap x={101} y={309} at={PICK_AT[0] - 0.15} />
      <Tap x={321} y={144} at={PRESS_AT - 0.15} />
    </Screen>
  );
}

export function AnalyticsPhone() {
  return (
    <Screen side="right">
      <div
        className="absolute inset-x-0 top-[112px] flex h-[628px] flex-col gap-3 bg-white px-3 pt-3.5 font-normal"
        style={play('laptop-fade', 0, 0.5, 'ease')}
      >
        <div className="flex h-9 items-center justify-between px-0.5">
          <span className="text-[25px] font-extrabold tracking-tight">Analytics</span>
          <span className="rounded-full bg-black/[0.05] px-3 py-1.5 text-[13px] font-semibold text-[#6d6c76]">12 months</span>
        </div>
        <div className="flex h-[236px] flex-col overflow-hidden rounded-2xl px-4 pt-3.5 ring-1 ring-black/10" style={play('laptop-rise', 0.4)}>
          <div className="flex justify-between text-[14px] text-[#6d6c76]">
            Net profit <span className="font-semibold text-[#0b7a50]">+48%</span>
          </div>
          <div className="text-[44px] font-bold leading-none tracking-tight">
            <Rolling value="£29,004" delay={0.7} />
          </div>
          <Trend w={337} h={130} delay={0.9} />
        </div>
        <div className="grid h-[120px] grid-cols-2 gap-3">
          <Stat label="Revenue" value="£41,242" delay={0.55}>
            <Trend w={150} h={36} delay={1.2} />
          </Stat>
          <Stat label="Items sold" value="856" delay={0.65}>
            <Trend w={150} h={36} delay={1.4} />
          </Stat>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl px-4 py-3.5 ring-1 ring-black/10" style={play('laptop-rise', 0.8)}>
          <div className="text-[16px] font-bold">Revenue by shop</div>
          {SHOPS.map((shop, i) => (
            <div key={shop.brand} className="flex items-center gap-2.5">
              <span className="grid w-10 place-items-center">
                <Logo brand={shop.brand} size={24} />
              </span>
              <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-black/[0.06]">
                <div
                  className={`h-full origin-left rounded-full ${shop.bar}`}
                  style={{
                    width: `${(Number(shop.total.replace(/\D/g, '')) / TOP_SHOP) * 100}%`,
                    ...play('laptop-grow-x', 1.5 + i * 0.15, 1),
                  }}
                />
              </div>
              <b className="w-[62px] text-right text-[15px]">{shop.total}</b>
            </div>
          ))}
        </div>
      </div>
    </Screen>
  );
}
