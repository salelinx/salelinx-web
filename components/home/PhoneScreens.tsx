'use client';

import type { ReactNode } from 'react';
import { CopyCells, Heading, Logo, ROWS, Rolling, SHOPS, ShopCard, Stat, Trend, play } from './LaptopScreen';
import { useTick } from './scene-hooks';

const SECONDS = 9;
const TOP_SHOP = 19081;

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

export function CrosslistPhone() {
  return (
    <Screen side="left">
      <div
        className="absolute inset-x-0 top-[112px] flex h-[628px] flex-col gap-3 bg-white px-3 pt-3.5 font-normal"
        style={play('laptop-fade', 0, 0.3, 'ease')}
      >
        <Heading name="Crosslist" from="Vinted to Depop and eBay" to="4 listings crosslisted" at={3.6} />
        {ROWS.map((brand, row) => (
          <ShopCard key={brand} brand={brand} className="grid grid-cols-4 gap-2 p-2.5">
            <CopyCells row={row} pitch={176 + 12} className="h-24" />
          </ShopCard>
        ))}
      </div>
    </Screen>
  );
}

export function AnalyticsPhone() {
  return (
    <Screen side="right">
      <div
        className="absolute inset-x-0 top-[112px] flex h-[628px] flex-col gap-3 bg-white px-3 pt-3.5 font-normal"
        style={play('laptop-fade', 0, 0.3, 'ease')}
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
