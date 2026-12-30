'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { GLYPH, type Brand } from '@/components/BrandWordmark';
import { Icon, type IconName } from '@/components/Icon';
import { usePrefersReducedMotion } from './scene-hooks';

export const ITEMS = [
  { name: 'Navy Harrington Jacket', price: '£48.00', src: '/home/items/jacket.webp' },
  { name: 'Cream Roll Neck', price: '£22.00', src: '/home/items/cream.webp' },
  { name: 'Western Buckle Belt', price: '£26.00', src: '/products/western-belt.jpg' },
  { name: 'Knitwear Bundle x5', price: '£30.00', src: '/home/items/knit.webp' },
  { name: 'Linen Mini Dress', price: '£18.00', src: '/home/items/linen.webp' },
  { name: 'Black Oversized Tee', price: '£14.00', src: '/home/items/tee.webp' },
  { name: 'Slim Black Sunglasses', price: '£12.00', src: '/products/black-sunglasses.jpg' },
  { name: 'Star Beanie', price: '£15.00', src: '/products/star-beanie.jpg' },
];
const PICKED = ITEMS.slice(0, 3);
export const PICK_AT = [0.9, 1.6, 2.3];
const COPY_AT = [4.1, 5.1, 6.1];
const COPY_S = 0.9;
const DONE_AT = 7.2;

const NAV: [string, IconName][] = [
  ['My Listings', 'grid'],
  ['Crosslist', 'crosslist-arrows'],
  ['Relist', 'relist'],
  ['Offers', 'tag'],
  ['Analytics', 'chart'],
  ['Messages', 'message'],
  ['Labels', 'truck'],
];

// Each month's revenue in hundreds of pounds.
const REVENUE = {
  depop: [10, 11, 12, 11, 14, 13, 12, 14, 16, 17, 20, 20],
  vinted: [12, 13, 14, 13, 16, 16, 13, 14, 17, 20, 22, 21],
  ebay: [2, 2, 3, 3, 4, 4, 3, 5, 5, 6, 7, 8],
};
export const SHOPS: { brand: Brand; total: string; bar: string }[] = [
  { brand: 'depop', total: '£17,009', bar: 'bg-depop' },
  { brand: 'vinted', total: '£19,081', bar: 'bg-vinted' },
  { brand: 'ebay', total: '£5,152', bar: 'bg-ebay' },
];
const MONTHS = 'JFMAMJJASOND'.split('');
const TOTALS = MONTHS.map((_, i) => REVENUE.depop[i] + REVENUE.vinted[i] + REVENUE.ebay[i]);
const PEAK = Math.max(...TOTALS);
const RUNNING = TOTALS.map((_, i) => TOTALS.slice(0, i + 1).reduce((a, b) => a + b));

export const play = (name: string, delay: number, seconds = 0.4, ease = 'cubic-bezier(0.2,0.8,0.2,1)'): CSSProperties => ({
  animation: `${name} ${seconds}s ${ease} ${delay}s both`,
});

export function Logo({ brand, size = 24 }: { brand: Brand; size?: number }) {
  if (brand === 'ebay') {
    return (
      <svg viewBox={GLYPH.ebay.wordmark.viewBox} style={{ height: size * 0.62 }}>
        {GLYPH.ebay.wordmark.d}
      </svg>
    );
  }
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-[28%] ${brand === 'depop' ? 'bg-depop' : 'bg-vinted'}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox={GLYPH[brand].mark.viewBox} fill="#fff" style={{ height: size * 0.6 }}>
        {GLYPH[brand].mark.d}
      </svg>
    </span>
  );
}

export function Photo({ src, className, style }: { src: string; className: string; style?: CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element -- small local photo inside a scaled screen
  return <img src={src} alt="" className={`object-cover ${className}`} style={style} />;
}

export function Tick({ delay, className }: { delay: number; className: string }) {
  return (
    <span
      className={`grid size-7 place-items-center rounded-full bg-[#0b6b49] ${className}`}
      style={play('laptop-pop', delay, 0.35)}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 12.5 4 4 8-9" />
      </svg>
    </span>
  );
}

export function Title({ from, to, at, className }: { from: string; to: string; at: number; className: string }) {
  return (
    <div className={`relative flex h-9 shrink-0 items-center font-bold tracking-tight ${className}`}>
      <span style={play('laptop-out', at, 0.25, 'ease')}>{from}</span>
      <span
        className={`absolute inset-0 flex items-center gap-2.5 ${className}`}
        style={play('laptop-rise', at + 0.15)}
      >
        <Tick delay={at + 0.2} className="" />
        {to}
      </span>
    </div>
  );
}

export function Heading({ name, from, to, at, press }: { name: string; from: string; to: string; at: number; press?: number }) {
  return (
    <div className="flex h-9 shrink-0 items-center justify-between">
      <span className="text-[23px] font-bold tracking-tight">{name}</span>
      <span className="relative flex h-9 text-[14px] font-semibold">
        <span style={play('laptop-out', at, 0.25, 'ease')}>
          <span
            className={`flex h-full items-center rounded-xl px-3.5 ${press ? 'bg-[#0b6b49] text-white' : 'bg-black/[0.05] text-[#6d6c76]'}`}
            style={press ? play('laptop-press', press, 0.3) : undefined}
          >
            {from}
          </span>
        </span>
        <span
          className="absolute inset-y-0 right-0 flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#dff3ea] px-3.5 text-[#0b6b49]"
          style={play('laptop-rise', at + 0.15)}
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 12.5 4 4 8-9" />
          </svg>
          {to}
        </span>
      </span>
    </div>
  );
}

export function Cursor({ className, style }: { className: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={`absolute w-9 drop-shadow-md ${className}`} style={style}>
      <path d="M5 2.5v17l4.6-4.3 2.9 6.6 3-1.3-2.9-6.5h6.3z" fill="#111" stroke="#fff" strokeWidth={1.5} />
    </svg>
  );
}

export type SceneProps = { onDone: () => void };

export function Frame({
  active,
  seconds,
  onDone,
  children,
  over,
  extra,
}: SceneProps & { active: string; seconds: number; children: ReactNode; over?: ReactNode; extra?: IconName }) {
  const nav: typeof NAV = extra ? [...NAV.slice(0, 2), [active, extra], ...NAV.slice(2)] : NAV;
  return (
    <div className="absolute inset-0 flex flex-col bg-white" style={play('laptop-fade', 0, 0.5, 'ease')}>
      <div className="flex h-10 shrink-0 items-center gap-2 bg-[#e4e5ea] px-4">
        {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
          <i key={c} className="size-3 rounded-full" style={{ background: c }} />
        ))}
        <span className="mx-auto w-[420px] -translate-x-6 rounded-lg bg-white py-1 text-center text-[13px] text-[#55555f]">
          SaleLinx
        </span>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="w-[150px] shrink-0 border-r border-black/10 bg-[#fafafa] px-2.5 pt-4">
          <div className="mb-4 flex items-center gap-2 px-2 text-[17px] font-bold">
            <Photo src="/salelinx-logo.png" className="h-6 w-auto" />
            SaleLinx
          </div>
          {nav.map(([label, icon]) => (
            <div
              key={label}
              className={`mb-1 flex h-9 items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 text-[13.5px] ${
                label === active ? 'bg-white font-semibold ring-1 ring-black/10' : 'text-[#6d6c76]'
              }`}
            >
              <span className={label === active ? 'text-depop' : ''}>
                <Icon name={icon} className="size-[16px] shrink-0" />
              </span>
              {label}
            </div>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-5">{children}</div>
      </div>
      {over}
      <i style={play('laptop-fade', 0, seconds)} onAnimationEnd={onDone} />
    </div>
  );
}

export const HEADER: Record<Brand, string> = {
  vinted: 'bg-vinted [&_path]:fill-white',
  depop: 'bg-depop [&_path]:fill-white',
  ebay: 'bg-ebay [&_path]:fill-ink',
};

export function ShopCard({ brand, className, children }: { brand: Brand; className: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl ring-1 ring-black/10">
      <div className={`grid h-[60px] place-items-center rounded-t-2xl ${HEADER[brand]}`}>
        <svg viewBox={GLYPH[brand].wordmark.viewBox} style={{ height: 30 }}>
          {GLYPH[brand].wordmark.d}
        </svg>
      </div>
      <div className={className}>{children}</div>
    </div>
  );
}

const TARGETS = ['depop', 'ebay'] as const;

function CopyAcross() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[#15151a]/45" style={play('laptop-fade', 3.4, 0.35, 'ease')}>
      <div className="rounded-3xl bg-white px-8 py-6" style={play('laptop-rise', 3.4, 0.5)}>
        <Title from="Copying from Vinted to Depop and eBay" to="3 items crosslisted" at={DONE_AT} className="mb-4 justify-center text-[26px]" />
        <div className="flex">
          <ShopCard brand="vinted" className="flex w-[250px] flex-col gap-3 p-4">
            {PICKED.map((item, i) => (
              <div key={item.name} className="relative flex items-center gap-3">
                <Photo src={item.src} className="size-[84px] shrink-0 rounded-xl" />
                {TARGETS.map((brand, t) => (
                  <Photo
                    key={brand}
                    src={item.src}
                    className="absolute left-0 top-0 z-10 size-[84px] rounded-xl"
                    style={
                      {
                        // From this row's photo to the item's slot in the Depop or eBay card.
                        '--x': `${330 + i * 96}px`,
                        '--y': `${t * 192 - i * 96}px`,
                        ...play('laptop-fly', COPY_AT[i], COPY_S, 'cubic-bezier(0.45,0,0.25,1)'),
                      } as CSSProperties
                    }
                  />
                ))}
                <div className="min-w-0 leading-snug">
                  <div className="text-[15px] font-medium">{item.name}</div>
                  <div className="mt-0.5 text-[17px] font-bold">{item.price}</div>
                </div>
              </div>
            ))}
          </ShopCard>
          <svg viewBox="0 0 80 368" className="w-20" fill="none" stroke="#0b6b49" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 184C44 184 30 88 64 88M10 184C44 184 30 280 64 280" strokeDasharray="2 12" className="laptop-march" />
            <path d="m56 77 12 11-12 11M56 269l12 11-12 11" />
          </svg>
          <div className="flex flex-col gap-4">
            {TARGETS.map((brand) => (
              <ShopCard key={brand} brand={brand} className="flex gap-3 p-4">
                {PICKED.map((item, i) => (
                  <div key={item.name} className="relative size-[84px] rounded-xl border-2 border-dashed border-black/15">
                    <Tick delay={COPY_AT[i] + COPY_S} className="absolute -right-2.5 -top-2.5 z-20" />
                  </div>
                ))}
              </ShopCard>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ListingGrid({ children }: { children: ReactNode }) {
  return <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-2 gap-3.5">{children}</div>;
}

export function ListingCard({
  item,
  brands,
  price = item.price,
  style,
  children,
}: {
  item: (typeof ITEMS)[number];
  brands: Brand[];
  price?: ReactNode;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div className="relative flex min-h-0 flex-col rounded-xl ring-1 ring-black/10" style={style}>
      <Photo src={item.src} className="min-h-0 w-full flex-1 rounded-t-xl" />
      <div className="px-3 py-2 leading-tight">
        <div className="truncate text-[13.5px]">{item.name}</div>
        <div className="text-[15px] font-bold">{price}</div>
      </div>
      <span className="absolute right-2 top-2 flex gap-1">
        {brands.map((brand) => (
          <span key={brand} className={brand === 'ebay' ? 'grid h-[26px] place-items-center rounded-[7px] bg-white px-1' : ''}>
            <Logo brand={brand} size={26} />
          </span>
        ))}
      </span>
      {children}
    </div>
  );
}

export function PickCount() {
  return (
    <span className="relative grid size-7 place-items-center rounded-full bg-white/20">
      0
      {PICK_AT.map((at, i) => (
        <b
          key={at}
          className="absolute inset-0 grid place-items-center rounded-full bg-white text-[#0b6b49]"
          style={play('laptop-pop', at, 0.3)}
        >
          {i + 1}
        </b>
      ))}
    </span>
  );
}

export function CrosslistScene({ onDone }: SceneProps) {
  return (
    <Frame
      active="Crosslist"
      seconds={9.4}
      onDone={onDone}
      over={
        <>
          <CopyAcross />
          <Cursor className="laptop-cursor left-0 top-0" />
        </>
      }
    >
      <div className="flex h-11 items-center gap-3 text-[15px] font-semibold">
        <span className="flex h-11 items-center gap-2.5 rounded-xl px-3.5 ring-1 ring-black/15">
          <Logo brand="vinted" /> Vinted
        </span>
        <Icon name="arrow-right" className="size-[20px] shrink-0" />
        <span className="flex h-11 items-center gap-2.5 rounded-xl px-3.5 ring-1 ring-black/15">
          <Logo brand="depop" /> Depop
        </span>
        <span className="flex h-11 items-center rounded-xl px-3.5 ring-1 ring-black/15">
          <Logo brand="ebay" size={34} />
        </span>
        <span
          className="ml-auto flex h-11 items-center gap-2.5 rounded-xl bg-[#0b6b49] pl-5 pr-3 text-white"
          style={play('laptop-press', 3.15, 0.3)}
        >
          Crosslist
          <PickCount />
        </span>
      </div>
      <ListingGrid>
        {ITEMS.map((item, i) => (
          <ListingCard key={item.name} item={item} brands={['vinted']}>
            {i < PICKED.length && (
              <>
                <span
                  className="absolute inset-0 rounded-xl ring-[3px] ring-[#0b6b49]"
                  style={play('laptop-fade', PICK_AT[i], 0.15)}
                />
                <Tick delay={PICK_AT[i]} className="absolute left-2 top-2" />
              </>
            )}
          </ListingCard>
        ))}
      </ListingGrid>
    </Frame>
  );
}

export const ROWS: Brand[] = ['vinted', 'depop', 'ebay'];
const HOP_AT = [0, 0.9, 2.3];
const HOP_S = 0.8;

export function CopyCard({ i, stacked }: { i: number; stacked?: boolean }) {
  const item = ITEMS[0];
  const landed = HOP_AT[i] + HOP_S;
  return (
    <ShopCard brand={ROWS[i]} className={stacked ? 'flex items-center gap-3 p-2.5' : 'p-4'}>
      <div className={`relative shrink-0 ${stacked ? 'size-24' : 'h-[266px]'}`}>
        {i ? (
          <div
            className="absolute inset-0 rounded-xl border-2 border-dashed border-black/15"
            style={play('laptop-out', landed - 0.2, 0.2, 'ease')}
          />
        ) : (
          <Photo src={item.src} className="size-full rounded-xl" />
        )}
        {i < 2 && (
          <Photo
            src={item.src}
            className="absolute inset-0 z-10 size-full rounded-xl"
            style={
              {
                '--x': stacked ? '0px' : 'calc(100% + 48px)',
                '--y': stacked ? '188px' : '0px',
                ...play('laptop-fly', HOP_AT[i + 1], HOP_S, 'cubic-bezier(0.45,0,0.25,1)'),
              } as CSSProperties
            }
          />
        )}
      </div>
      <div className={`min-w-0 flex-1 ${stacked ? '' : 'my-3'}`} style={i ? play('laptop-fade', landed, 0.3, 'ease') : undefined}>
        <div className="truncate text-[15px]">{item.name}</div>
        <div className="text-[25px] font-bold leading-tight">{item.price}</div>
      </div>
      <div
        className={`relative grid shrink-0 place-items-center rounded-xl font-semibold text-[#6d6c76] ring-1 ring-inset ring-black/15 ${
          stacked ? 'h-10 w-[92px] text-[14px]' : 'h-12 text-[16px]'
        }`}
      >
        {i ? 'Not listed' : 'Live'}
        {i > 0 && (
          <span
            className="absolute inset-0 grid place-items-center rounded-xl bg-[#0b6b49] text-white"
            style={play('laptop-fade', landed, 0.25, 'ease')}
          >
            Listed
          </span>
        )}
      </div>
    </ShopCard>
  );
}

function CopyScene({ onDone }: SceneProps) {
  return (
    <Frame active="Crosslist" seconds={5.8} onDone={onDone}>
      <Heading name="Crosslist" from="Vinted to Depop and eBay" to="Live on all 3 shops" at={3.5} />
      <div className="grid grid-cols-3 gap-4">
        {ROWS.map((brand, i) => (
          <CopyCard key={brand} i={i} />
        ))}
      </div>
    </Frame>
  );
}

function MyListings() {
  return (
    <>
      <div className="flex h-11 items-center text-[23px] font-bold tracking-tight">My Listings</div>
      <ListingGrid>
        {ITEMS.map((item) => (
          <ListingCard key={item.name} item={item} brands={['depop', 'vinted', 'ebay']} />
        ))}
      </ListingGrid>
    </>
  );
}

const GONE_AT = [0.8, 2, 2.9];

function SoldScene({ onDone }: SceneProps) {
  const item = ITEMS[0];
  return (
    <Frame active="Linking" extra="link" seconds={5.8} onDone={onDone}>
      <Heading name="Linking" from="Sold on Depop" to="Removed from Vinted and eBay" at={3.7} />
      <div className="grid grid-cols-3 gap-4">
        {SHOPS.map(({ brand }, i) => (
          <ShopCard key={brand} brand={brand} className="p-4">
            <Photo
              src={item.src}
              className="h-[266px] w-full rounded-xl"
              style={i ? play('laptop-remove', GONE_AT[i], 0.6, 'ease') : undefined}
            />
            <div className="mt-3 truncate text-[15px]">{item.name}</div>
            <div className="mb-3 text-[25px] font-bold leading-tight">{item.price}</div>
            <div className="relative grid h-12 place-items-center rounded-xl text-[16px] font-semibold text-[#6d6c76] ring-1 ring-inset ring-black/15">
              Live
              <span
                className={`absolute inset-0 grid place-items-center rounded-xl text-white ${i ? 'bg-ink' : 'bg-[#0b6b49]'}`}
                style={play('laptop-fade', GONE_AT[i], 0.25, 'ease')}
              >
                {i ? 'Removed' : 'Sold'}
              </span>
            </div>
          </ShopCard>
        ))}
      </div>
    </Frame>
  );
}

const EDITS: { brand: Brand; price: string }[] = [
  { brand: 'depop', price: '£43.20' },
  { brand: 'vinted', price: '£19.80' },
  { brand: 'ebay', price: '£23.40' },
  { brand: 'vinted', price: '£27.00' },
  { brand: 'depop', price: '£16.20' },
  { brand: 'ebay', price: '£12.60' },
  { brand: 'vinted', price: '£10.80' },
  { brand: 'depop', price: '£13.50' },
];

function Repriced({ i, at }: { i: number; at: number }) {
  return (
    <ListingCard
      item={ITEMS[i]}
      brands={[EDITS[i].brand]}
      price={
        <span className="relative block h-7 text-[20px] leading-7">
          <span style={play('laptop-out', at, 0.2, 'ease')}>{ITEMS[i].price}</span>
          <span className="absolute left-0 top-0 text-[#0b6b49]" style={play('laptop-rise', at + 0.1)}>
            {EDITS[i].price} <s className="text-[14px] font-medium text-[#85848e]">{ITEMS[i].price}</s>
          </span>
        </span>
      }
    >
      <span className="absolute inset-0 rounded-xl ring-[3px] ring-[#0b6b49]" style={play('laptop-fade', at, 0.2)} />
    </ListingCard>
  );
}

function PriceScene({ onDone }: SceneProps) {
  return (
    <Frame active="Bulk edit" extra="pencil" seconds={5.8} onDone={onDone}>
      <Heading name="Bulk edit" from="Drop prices by 10%" to="8 prices changed" at={3.3} press={1.2} />
      <ListingGrid>
        {EDITS.map((edit, i) => (
          <Repriced key={edit.price} i={i} at={1.5 + i * 0.15} />
        ))}
      </ListingGrid>
    </Frame>
  );
}
const APPLY_AT = 2.7;
const EDITED_AT = 4.9;

export function BulkEditScene({ onDone }: SceneProps) {
  return (
    <Frame
      active="My Listings"
      seconds={7.2}
      onDone={onDone}
      over={
        <div className="absolute inset-0 grid place-items-center bg-[#15151a]/45">
          <div className="rounded-3xl bg-white px-8 py-6" style={play('laptop-rise', 0.1, 0.5)}>
            <Title from="Edit every listing at once" to="6 prices changed" at={EDITED_AT} className="mb-4 justify-center text-[26px]" />
            <div className="flex gap-6">
              <div className="grid h-[430px] w-[540px] grid-cols-3 grid-rows-2 gap-3.5">
                {EDITS.slice(0, 6).map((edit, i) => (
                  <Repriced key={edit.price} i={i} at={APPLY_AT + 0.4 + i * 0.25} />
                ))}
              </div>
              <div className="flex w-[230px] flex-col rounded-2xl p-5 ring-1 ring-black/10">
                <div className="mb-4 text-[20px] font-bold">Bulk edit</div>
                <EditField label="Field">Price</EditField>
                <EditField label="Change">Decrease by %</EditField>
                <EditField label="Amount">
                  <span style={play('laptop-fade', 1.1, 0.1)}>1</span>
                  <span style={play('laptop-fade', 1.4, 0.1)}>0</span>
                </EditField>
                <div
                  className="relative mt-auto grid h-14 place-items-center rounded-xl bg-[#0b6b49] text-[18px] font-semibold text-white"
                  style={play('laptop-press', APPLY_AT, 0.3)}
                >
                  Apply to all
                  <Cursor
                    className="left-[150px] top-7"
                    style={{
                      animation: `${play('laptop-point', 1.7, 0.9).animation}, ${play('laptop-out', APPLY_AT + 0.6, 0.3).animation}`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <MyListings />
    </Frame>
  );
}

function EditField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-4">
      <div className="mb-1.5 text-[14px] text-[#6d6c76]">{label}</div>
      <div className="flex h-12 items-center rounded-xl px-3.5 text-[18px] font-semibold ring-1 ring-black/15">{children}</div>
    </div>
  );
}

const CHATS: { brand: Brand; buyer: string; ask: string; reply: string; open: number }[] = [
  { brand: 'depop', buyer: 'Mia', ask: 'Is this still available?', reply: 'Yes, ready to post!', open: 0.7 },
  { brand: 'vinted', buyer: 'Jonas', ask: 'What size is it?', reply: 'It fits a size M', open: 3.2 },
  { brand: 'ebay', buyer: 'Priya', ask: 'Can you post it today?', reply: 'Yes, posting at 4pm', open: 5.2 },
];
const TYPE_S = 0.6;
const CHATS_DONE_AT = 6.8;
const typedAt = (open: number) => open + 0.5;
const sentAt = (open: number) => typedAt(open) + TYPE_S + 0.2;

export function MessagesScene({ onDone }: SceneProps) {
  return (
    <Frame active="Messages" seconds={8.4} onDone={onDone}>
      <Heading name="Messages" from="3 need a reply" to="All 3 buyers answered" at={CHATS_DONE_AT} />
      <div className="flex min-h-0 flex-1 gap-4">
        <div className="flex w-[330px] shrink-0 flex-col gap-3">
          {CHATS.map(({ brand, buyer, ask, open }, i) => (
            <div
              key={brand}
              className="relative flex flex-1 items-center gap-4 rounded-2xl p-3.5 ring-1 ring-black/10"
              style={play('laptop-rise', 0.2 + i * 0.3, 0.5)}
            >
              <span
                className="absolute inset-0 rounded-2xl ring-[3px] ring-[#0b6b49]"
                style={{
                  animation: `${play('laptop-fade', open, 0.2).animation}, ${play('laptop-out', CHATS[i + 1]?.open ?? CHATS_DONE_AT, 0.2).animation}`,
                }}
              />
              <Photo src={ITEMS[i].src} className="size-[116px] shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 leading-snug">
                <div className="flex h-7 items-center justify-between text-[20px] font-bold">
                  {buyer}
                  <Logo brand={brand} size={26} />
                </div>
                <div className="mt-1 text-[16px] text-[#55555f]">{ask}</div>
                <div className="relative mt-1.5 h-7">
                  <span
                    className="inline-block rounded-md bg-[#fdeccb] px-2 py-0.5 text-[13px] font-semibold text-[#7a4b00]"
                    style={play('laptop-out', sentAt(open), 0.2, 'ease')}
                  >
                    Needs reply
                  </span>
                  <Tick delay={sentAt(open) + 0.1} className="absolute left-0 top-0" />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="relative flex-1 overflow-hidden rounded-2xl ring-1 ring-black/10">
          {CHATS.map(({ brand, buyer, ask, reply, open }, i) => (
            <div
              key={brand}
              className="absolute inset-0 flex flex-col bg-white"
              style={play('laptop-fade', open, 0.25, 'ease')}
            >
              <div className={`flex h-[60px] shrink-0 items-center justify-between px-5 ${HEADER[brand]}`}>
                <span className={`text-[20px] font-bold ${brand === 'ebay' ? '' : 'text-white'}`}>{buyer}</span>
                <svg viewBox={GLYPH[brand].wordmark.viewBox} style={{ height: 26 }}>
                  {GLYPH[brand].wordmark.d}
                </svg>
              </div>
              <div className="flex flex-1 flex-col gap-3.5 p-5 text-[19px]">
                <div className="flex items-center gap-3 border-b border-black/10 pb-3.5 text-[16px]">
                  <Photo src={ITEMS[i].src} className="size-14 rounded-lg" />
                  <span className="font-medium">{ITEMS[i].name}</span>
                  <b className="ml-auto">{ITEMS[i].price}</b>
                </div>
                <span
                  className="self-start rounded-2xl rounded-bl-md bg-black/[0.06] px-4 py-2.5"
                  style={play('laptop-rise', open + 0.1, 0.3)}
                >
                  {ask}
                </span>
                <span
                  className="self-end rounded-2xl rounded-br-md bg-[#0b6b49] px-4 py-2.5 text-white"
                  style={play('laptop-rise', sentAt(open), 0.35)}
                >
                  {reply}
                </span>
              </div>
              <div className="m-4 flex h-14 shrink-0 items-center rounded-2xl pl-4 pr-2 text-[18px] ring-1 ring-black/15">
                <span className="flex-1 whitespace-pre" style={play('laptop-out', sentAt(open), 0.1)}>
                  {reply.split('').map((c, n) => (
                    <span key={n} style={play('laptop-fade', typedAt(open) + (n / reply.length) * TYPE_S, 0.01)}>
                      {c}
                    </span>
                  ))}
                </span>
                <span
                  className="rounded-xl bg-[#0b6b49] px-4 py-2 text-[16px] font-semibold text-white"
                  style={play('laptop-press', sentAt(open) - 0.15, 0.3)}
                >
                  Send
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

const OFFERS: { brand: Brand; offer: string; answer: string; at: number }[] = [
  { brand: 'depop', offer: '£44.00', answer: 'Accepted', at: 2 },
  { brand: 'vinted', offer: '£18.00', answer: 'Countered at £20.00', at: 3.4 },
  { brand: 'ebay', offer: '£23.00', answer: 'Accepted', at: 4.8 },
];

export function OffersScene({ onDone }: SceneProps) {
  return (
    <Frame active="Offers" seconds={7.2} onDone={onDone}>
      <Heading name="Offers" from="3 new offers" to="3 offers answered" at={5.5} />
      <div className="relative grid grid-cols-3 gap-4">
        {OFFERS.map(({ brand, offer, answer, at }, i) => (
          <ShopCard key={brand} brand={brand} className="p-4">
            <Photo src={ITEMS[i].src} className="h-[266px] w-full rounded-xl" />
            <div className="mt-3 truncate text-[15px]">{ITEMS[i].name}</div>
            <div className="mb-3 text-[25px] font-bold leading-tight">
              {offer} <s className="text-[16px] font-medium text-[#85848e]">{ITEMS[i].price}</s>
            </div>
            <div className="relative grid h-12 grid-cols-2 gap-2 text-[16px] font-semibold">
              <span className="grid place-items-center rounded-xl bg-[#0b6b49] text-white">Accept</span>
              <span className="grid place-items-center rounded-xl ring-1 ring-inset ring-black/15">Counter</span>
              <span
                className={`absolute inset-0 grid place-items-center rounded-xl ${answer === 'Accepted' ? 'bg-[#dff3ea] text-[#0b6b49]' : 'bg-ink text-white'}`}
                style={play('laptop-fade', at, 0.25, 'ease')}
              >
                {answer}
              </span>
            </div>
          </ShopCard>
        ))}
        <Cursor className="laptop-answer bottom-0 left-0" />
      </div>
    </Frame>
  );
}

export function Rolling({ value, delay }: { value: string; delay: number }) {
  return (
    <span className="inline-flex h-[1.2em] overflow-hidden leading-[1.2] tabular-nums">
      {value.split('').map((c, i) =>
        /\d/.test(c) ? (
          <span
            key={i}
            className="flex flex-col"
            style={{ transform: `translateY(-${Number(c) * 1.2}em)`, ...play('laptop-roll', delay + i * 0.08, 1.3) }}
          >
            {'0123456789'.split('').map((d) => (
              <span key={d}>{d}</span>
            ))}
          </span>
        ) : (
          <span key={i}>{c}</span>
        ),
      )}
    </span>
  );
}

export function Trend({ w, h, delay }: { w: number; h: number; delay: number }) {
  const line = (scale: number) =>
    RUNNING.map((v, i) => `${i ? 'L' : 'M'}${6 + (i / 11) * (w - 14)} ${h - 4 - (v / RUNNING[11]) * scale * (h - 14)}`).join('');
  const now = line(1);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-auto block w-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`${now}V${h}H6Z`} fill="#0b8a5c" fillOpacity={0.14} style={play('laptop-fade', delay + 0.9, 0.9, 'ease')} />
      <path d={line(0.66)} stroke="#a3a2ab" strokeWidth={2} strokeDasharray="4 6" style={play('laptop-fade', delay, 0.6, 'ease')} />
      <path
        d={now}
        pathLength={1}
        strokeDasharray={1}
        stroke="#0b7a50"
        strokeWidth={3.5}
        style={play('laptop-draw', delay, 1.7, 'cubic-bezier(0.5,0,0.3,1)')}
      />
      <circle cx={w - 8} cy={10} r={5.5} fill="#0b7a50" className="laptop-box" style={play('laptop-pop', delay + 1.6, 0.3)} />
    </svg>
  );
}

export function Stat({ label, value, delay, children }: { label: string; value: string; delay: number; children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-col rounded-2xl px-4 pb-3 pt-3 ring-1 ring-black/10" style={play('laptop-rise', delay)}>
      <div className="text-[13.5px] text-[#6d6c76]">{label}</div>
      <div className="text-[25px] font-bold tracking-tight">
        <Rolling value={value} delay={delay + 0.1} />
      </div>
      {children}
    </div>
  );
}

function Meter({ fill, delay }: { fill: number; delay: number }) {
  return (
    <div className="mb-1 mt-auto h-2.5 overflow-hidden rounded-full bg-black/[0.07]">
      <div
        className="h-full origin-left rounded-full bg-[#0b8a5c]"
        style={{ width: `${fill}%`, ...play('laptop-grow-x', delay, 1.1) }}
      />
    </div>
  );
}

export function AnalyticsScene({ onDone }: SceneProps) {
  return (
    <Frame active="Analytics" seconds={7.5} onDone={onDone}>
      <div className="flex h-9 items-center justify-between">
        <span className="text-[23px] font-bold tracking-tight">Analytics</span>
        <span className="flex gap-1 rounded-xl bg-black/[0.05] p-1 text-[13px] font-semibold text-[#6d6c76]">
          {['7D', '30D', '90D', '12M'].map((r) => (
            <span key={r} className={`rounded-lg px-3 py-1 ${r === '12M' ? 'bg-white text-ink shadow-sm' : ''}`}>
              {r}
            </span>
          ))}
        </span>
      </div>
      <div className="grid h-[256px] grid-cols-[1.1fr_1fr] gap-3.5">
        <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl px-5 pt-4 ring-1 ring-black/10" style={play('laptop-rise', 0.15)}>
          <div className="flex justify-between text-[14px] text-[#6d6c76]">
            Net profit <span className="font-semibold text-[#0b7a50]">+48%</span>
          </div>
          <div className="text-[46px] font-bold leading-none tracking-tight">
            <Rolling value="£29,004" delay={0.4} />
          </div>
          <Trend w={400} h={140} delay={0.6} />
        </div>
        <div className="grid min-h-0 grid-cols-2 grid-rows-2 gap-3.5">
          <Stat label="Revenue" value="£41,242" delay={0.25}>
            <Trend w={170} h={42} delay={0.9} />
          </Stat>
          <Stat label="Items sold" value="856" delay={0.35}>
            <Trend w={170} h={42} delay={1.1} />
          </Stat>
          <Stat label="Sell-through" value="80%" delay={0.45}>
            <Meter fill={80} delay={1.2} />
          </Stat>
          <Stat label="Live stock value" value="£12,791" delay={0.55}>
            <Meter fill={61} delay={1.4} />
          </Stat>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col rounded-2xl px-5 pb-3 pt-3.5 ring-1 ring-black/10" style={play('laptop-rise', 0.6)}>
        <div className="flex items-center gap-5 text-[14px]">
          <span className="mr-auto text-[16px] font-bold">Revenue by shop</span>
          {SHOPS.map((s) => (
            <span key={s.brand} className="flex items-center gap-2">
              <Logo brand={s.brand} size={22} />
              <b>{s.total}</b>
            </span>
          ))}
        </div>
        <div className="mt-3 flex min-h-0 flex-1 items-end gap-5 border-b border-black/10 px-2">
          {TOTALS.map((total, m) => (
            <div
              key={m}
              className="flex flex-1 origin-bottom flex-col-reverse overflow-hidden rounded-t-md"
              style={{ height: `${(total / PEAK) * 100}%`, ...play('laptop-grow-y', 1.3 + m * 0.09, 0.8) }}
            >
              {SHOPS.map((s) => (
                <div key={s.brand} className={s.bar} style={{ height: `${(REVENUE[s.brand][m] / total) * 100}%` }} />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex gap-5 px-2 text-center text-[12px] text-[#8b8a94]">
          {MONTHS.map((m, i) => (
            <span key={i} className="flex-1">
              {m}
            </span>
          ))}
        </div>
      </div>
    </Frame>
  );
}

const SCENES = [AnalyticsScene, CopyScene, PriceScene, MessagesScene, OffersScene, SoldScene];

export function Stage({
  scenes,
  still = 0,
  flat,
}: {
  scenes: ((props: SceneProps) => ReactNode)[];
  still?: number;
  flat?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [turn, setTurn] = useState(0);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  // The outgoing scene stays underneath while the next one fades in over it.
  const shown = reduced ? [still] : [turn - 1, turn].filter((n) => n >= 0);

  return (
    <div ref={stage} aria-hidden dir="ltr" className="pointer-events-none absolute inset-0 select-none">
      {width > 0 && (
        <div
          className={`laptop-screen text-ink ${flat ? 'laptop-flat' : ''}`}
          style={{ '--stage': width / 1000 } as CSSProperties}
        >
          {shown.map((n) => {
            const Scene = scenes[n % scenes.length];
            return <Scene key={n} onDone={() => setTurn(n + 1)} />;
          })}
        </div>
      )}
    </div>
  );
}

export function LaptopScreen() {
  return <Stage scenes={SCENES} />;
}
