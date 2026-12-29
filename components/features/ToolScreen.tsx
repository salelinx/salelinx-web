'use client';

import type { CSSProperties, ReactNode } from 'react';
import type { Brand } from '@/components/BrandWordmark';
import { Icon } from '@/components/Icon';
import {
  AnalyticsScene,
  BulkEditScene,
  CrosslistScene,
  Cursor,
  Frame,
  ITEMS,
  ListingCard,
  ListingGrid,
  Logo,
  MessagesScene,
  OffersScene,
  PICK_AT,
  Photo,
  PickCount,
  ShopCard,
  Stage,
  Tick,
  Title,
  play,
  type SceneProps,
} from '@/components/home/LaptopScreen';

const GLIDE = 'cubic-bezier(0.45,0,0.25,1)';
const both = (...styles: CSSProperties[]): CSSProperties => ({
  animation: styles.map((s) => s.animation).join(', '),
});
const point = (arrive: number, leave: number) =>
  both(play('laptop-point', arrive - 0.9, 0.9), play('laptop-out', leave, 0.3));

const MINT = 'bg-[#dff3ea] text-[#0b6b49]';
const AMBER = 'bg-[#fdeccb] text-[#7a4b00]';
const PLAIN = 'bg-[#f1f1f4] text-[#55555f]';
const CHIP = 'whitespace-nowrap rounded-md px-2 py-0.5 text-[13.5px] font-semibold';
const MUTED = 'text-[#6d6c76]';
const OUTLINE = 'ring-1 ring-inset ring-black/15';

function Button({
  presses,
  className = 'h-11 px-5 text-[15px]',
  children,
}: {
  presses: number[];
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center gap-2.5 rounded-xl bg-[#0b6b49] font-semibold text-white ${className}`}
      style={both(...presses.map((at) => play('laptop-press', at, 0.3)))}
    >
      {children}
      {presses.length > 0 && (
        <Cursor className="left-1/2 top-1/2 z-20" style={point(presses[0], presses[presses.length - 1] + 0.6)} />
      )}
    </span>
  );
}

function Swap({ at, to, end, children }: { at: number; to: ReactNode; end?: boolean; children: ReactNode }) {
  return (
    <span className="relative inline-flex">
      <span style={play('laptop-out', at, 0.2, 'ease')}>{children}</span>
      <span className={`absolute top-0 whitespace-nowrap ${end ? 'right-0' : 'left-0'}`} style={play('laptop-rise', at + 0.1)}>
        {to}
      </span>
    </span>
  );
}

function Steps({ steps, className }: { steps: [label: string, at: number, tone: string][]; className: string }) {
  return steps.map(([label, at, tone], i) => (
    <b
      key={label}
      className={`absolute ${CHIP} ${tone} ${className}`}
      style={both(play('laptop-pop', at, 0.3), ...(steps[i + 1] ? [play('laptop-out', steps[i + 1][1], 0.2, 'ease')] : []))}
    >
      {label}
    </b>
  ));
}

function Switch({ at }: { at?: number }) {
  return (
    <span className={`relative h-7 w-12 shrink-0 rounded-full ${at ? 'bg-black/15' : 'bg-[#0b8a5c]'}`}>
      {at && <span className="absolute inset-0 rounded-full bg-[#0b8a5c]" style={play('laptop-fade', at, 0.25, 'ease')} />}
      <span
        className={`absolute top-1 size-5 rounded-full bg-white shadow ${at ? 'left-1' : 'right-1'}`}
        style={at ? ({ '--x': '20px', ...play('laptop-move', at, 0.25, 'ease') } as CSSProperties) : undefined}
      />
      {at && <Cursor className="left-6 top-4 z-20" style={point(at, at + 0.6)} />}
    </span>
  );
}

function Row({
  item,
  brand,
  sub,
  at,
  className = 'min-h-0 flex-1',
  photo = 'size-12',
  children,
}: {
  item: number;
  brand: Brand;
  sub: string;
  at?: number;
  className?: string;
  photo?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-xl px-3 text-left ring-1 ring-black/10 ${className}`}
      style={at === undefined ? undefined : play('laptop-rise', at)}
    >
      <Photo src={ITEMS[item].src} className={`shrink-0 rounded-lg ${photo}`} />
      <span className="grid w-9 shrink-0 place-items-center">
        <Logo brand={brand} size={22} />
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-[14.5px] font-semibold">{ITEMS[item].name}</div>
        <div className={`truncate text-[13px] ${MUTED}`}>{sub}</div>
      </div>
      {children}
    </div>
  );
}

const SHOPS: { brand: Brand; name: string; read: number }[] = [
  { brand: 'depop', name: 'Depop', read: 0.7 },
  { brand: 'vinted', name: 'Vinted', read: 1.8 },
  { brand: 'ebay', name: 'eBay', read: 2.9 },
];
const FILTER_AT = 5.6;

function ListingsScene({ onDone }: SceneProps) {
  return (
    <Frame active="My Listings" seconds={8.4} onDone={onDone}>
      <div className="flex h-11 items-center gap-2.5">
        <Title from="Reading your shops" to="Every listing in one grid" at={4} className="flex-1 text-[23px]" />
        {SHOPS.map(({ brand, read }) => (
          <span key={brand} className="flex h-9 w-[138px] items-center gap-2 rounded-xl px-2.5 text-[13px] ring-1 ring-black/10">
            <Logo brand={brand} size={22} />
            <span className="relative flex-1">
              <span className="text-[#6d6c76]" style={play('laptop-out', read, 0.2, 'ease')}>
                Reading
              </span>
              <span
                className="absolute inset-0 flex items-center gap-1.5 font-semibold text-[#0b6b49]"
                style={play('laptop-rise', read + 0.1)}
              >
                <i className="size-2 rounded-full bg-[#0b8a5c]" />
                Just now
              </span>
            </span>
          </span>
        ))}
      </div>
      <div className="flex h-9 items-center gap-2 text-[13.5px] font-semibold">
        {[undefined, ...SHOPS.map((s) => s.brand)].map((brand) => {
          const label = brand ? <Logo brand={brand} size={20} /> : 'All';
          return (
            <span
              key={brand ?? 'all'}
              className="relative flex h-9 items-center rounded-lg px-3.5 ring-1 ring-inset ring-black/10"
              style={brand === 'vinted' ? play('laptop-press', FILTER_AT - 0.1, 0.3) : undefined}
            >
              {label}
              {(!brand || brand === 'vinted') && (
                <span
                  className="absolute inset-0 grid place-items-center rounded-lg bg-ink text-white"
                  style={brand ? play('laptop-fade', FILTER_AT, 0.2, 'ease') : play('laptop-out', FILTER_AT, 0.2, 'ease')}
                >
                  {label}
                </span>
              )}
              {brand === 'vinted' && <Cursor className="left-8 top-5 z-20" style={point(FILTER_AT - 0.1, FILTER_AT + 0.6)} />}
            </span>
          );
        })}
        <span className="ml-auto flex h-9 w-[230px] items-center gap-2 rounded-lg px-3 font-normal text-[#8b8a94] ring-1 ring-inset ring-black/10">
          <Icon name="search" className="size-[16px] shrink-0" />
          Search title or brand
        </span>
      </div>
      <ListingGrid>
        {ITEMS.map((item, i) => {
          const { brand, read } = SHOPS[i % 3];
          const arrive = play('laptop-pop', read + 0.15 + Math.floor(i / 3) * 0.14, 0.4);
          return (
            <ListingCard
              key={item.name}
              item={item}
              brands={[brand]}
              style={brand === 'vinted' ? arrive : both(arrive, play('laptop-remove', FILTER_AT + 0.1, 0.4, 'ease'))}
            />
          );
        })}
      </ListingGrid>
    </Frame>
  );
}

const SHOP = [
  ...ITEMS.map((item) => item.src),
  '/products/grey-star-beanie.jpg',
  '/products/cross-necklace.jpg',
  '/products/strawberry-rings.jpg',
  '/products/union-jack-beanie.jpg',
  '/products/crystal-cross.jpg',
  '/products/rose-charm.jpg',
  '/products/white-star-beanie.jpg',
];
const MOVED = 7;
const DRAG_AT = 2;
const APPLY_AT = 4.6;
const APPLIED_AT = 6.3;

function ShopGrid({ cols, size, gap, cursor }: { cols: number; size: number; gap: number; cursor?: boolean }) {
  const spot = (i: number) => [(i % cols) * (size + gap), Math.floor(i / cols) * (size + gap)];
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)`, gap }}>
      {SHOP.map((src, i) => {
        const to = i === MOVED ? 0 : i < MOVED ? i + 1 : i;
        const [x, y] = spot(i);
        const [toX, toY] = spot(to);
        const move = i === MOVED ? play('laptop-move', DRAG_AT, 1.1, GLIDE) : play('laptop-move', DRAG_AT + 0.4 + i * 0.05, 0.6, GLIDE);
        return (
          <div
            key={src}
            className={`relative ${i === MOVED ? 'z-10' : ''}`}
            style={{ height: size, '--x': `${toX - x}px`, '--y': `${toY - y}px`, ...(to !== i && move) } as CSSProperties}
          >
            <Photo src={src} className="size-full rounded-lg" />
            {i === MOVED && (
              <span
                className="absolute inset-0 rounded-lg shadow-xl ring-[3px] ring-[#0b6b49]"
                style={play('laptop-fade', DRAG_AT - 0.3, 0.2)}
              />
            )}
            {i === MOVED && cursor && <Cursor className="left-1/2 top-1/2 z-20" style={point(DRAG_AT - 0.3, DRAG_AT + 1.4)} />}
          </div>
        );
      })}
    </div>
  );
}

function Profile({ small }: { small?: boolean }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <Photo src="/home/items/knit.webp" className={`shrink-0 rounded-full ${small ? 'size-9' : 'size-11'}`} />
      <div className="leading-tight">
        <div className={`font-bold ${small ? 'text-[13px]' : 'text-[15px]'}`}>@yourshop</div>
        <div className={`text-[#6d6c76] ${small ? 'text-[10.5px]' : 'text-[12.5px]'}`}>1.2k followers, 340 sold</div>
      </div>
    </div>
  );
}

function ShopDesignerScene({ onDone }: SceneProps) {
  return (
    <Frame active="Shop Designer" extra="layout" seconds={8.4} onDone={onDone}>
      <div className="relative flex h-11 items-center gap-2.5 text-[15px] font-semibold">
        <Title from="Drag your Depop shop into order" to="Layout applied to your shop" at={APPLIED_AT} className="flex-1 text-[23px]" />
        <span className="flex h-11 items-center rounded-xl px-4 ring-1 ring-inset ring-black/15">Reset</span>
        <Button presses={[APPLY_AT]}>Apply Layout</Button>
        <span
          className="absolute inset-x-0 -bottom-2.5 h-1.5 overflow-hidden rounded-full bg-black/[0.07]"
          style={both(play('laptop-fade', APPLY_AT, 0.2), play('laptop-out', APPLIED_AT + 0.3, 0.3))}
        >
          <span
            className="block h-full origin-left rounded-full bg-[#0b8a5c]"
            style={play('laptop-grow-x', APPLY_AT + 0.1, APPLIED_AT - APPLY_AT - 0.1, 'ease-in-out')}
          />
        </span>
      </div>
      <div className="flex min-h-0 flex-1 gap-4 text-[13px] font-semibold text-[#6d6c76]">
        <div className="flex w-[230px] shrink-0 flex-col gap-2">
          Mobile
          <div className="flex-1 rounded-[30px] bg-ink p-[7px]">
            <div className="h-full rounded-[23px] bg-white px-3 pt-4 text-ink">
              <Profile small />
              <ShopGrid cols={3} size={60} gap={6} />
            </div>
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-2">
          Desktop
          <div className="flex-1 rounded-2xl p-4 text-ink ring-1 ring-black/10">
            <Profile />
            <ShopGrid cols={5} size={96} gap={13} cursor />
          </div>
        </div>
      </div>
    </Frame>
  );
}

const CHOOSE_AT = 1.7;
const SCORE_AT = 2.1;
const SORT_AT = 2.9;
const MATCHED_AT = 3.7;
const LINK_AT = 5.3;
const LINKED_AT = 5.6;
const ROW_STEP = 114;
const SOLD_AT = 6.8;
const DOWN_AT = { depop: 0, vinted: 7.6, ebay: 8.2 };
const CLEARED_AT = 8.8;

// Each column in the order it starts in; `to` is the row it sorts into.
const COLUMNS: { brand: Brand; rows: { item: number; name: string; score?: number; to: number }[] }[] = [
  {
    brand: 'depop',
    rows: [
      { item: 0, name: 'Navy Harrington Jacket', to: 0 },
      { item: 1, name: 'Cream Roll Neck', to: 1 },
      { item: 2, name: 'Western Buckle Belt', to: 2 },
    ],
  },
  {
    brand: 'vinted',
    rows: [
      { item: 2, name: 'Buckle Belt, Western', score: 12, to: 1 },
      { item: 0, name: 'Harrington Jacket Navy', score: 94, to: 0 },
      { item: 1, name: 'Cream Roll Neck Jumper', score: 8, to: 2 },
    ],
  },
  {
    brand: 'ebay',
    rows: [
      { item: 1, name: 'Roll Neck Knit, Cream', score: 6, to: 2 },
      { item: 2, name: 'Western Belt with Buckle', score: 18, to: 1 },
      { item: 0, name: 'Mens Navy Harrington Jacket', score: 91, to: 0 },
    ],
  },
];

function LinkingScene({ onDone }: SceneProps) {
  return (
    <Frame active="Linking" extra="link" seconds={10.8} onDone={onDone}>
      <div className="relative">
        <Title from="Pick a listing to find its matches" to="Linked on Depop, Vinted and eBay" at={LINKED_AT} className="text-[23px]" />
        <span
          className="absolute inset-0 flex items-center gap-2.5 bg-white text-[23px] font-bold tracking-tight"
          style={play('laptop-rise', CLEARED_AT)}
        >
          <Tick delay={CLEARED_AT + 0.1} className="" />
          Sold on Depop, taken down on Vinted and eBay
        </span>
      </div>
      <div className="relative grid grid-cols-3 gap-4">
        {COLUMNS.map(({ brand, rows }) => (
          <ShopCard key={brand} brand={brand} className="flex flex-col gap-2.5 p-3">
            {rows.map(({ item, name, score, to }, i) => {
              const gone = item || !DOWN_AT[brand] ? undefined : play('laptop-remove', DOWN_AT[brand], 0.4, 'ease');
              return (
                <div
                  key={name}
                  className={`relative flex h-[104px] items-center gap-3 rounded-xl bg-white p-2.5 ring-1 ring-black/10 ${item ? '' : 'z-10'}`}
                  style={
                    to === i
                      ? undefined
                      : ({ '--y': `${(to - i) * ROW_STEP}px`, ...play('laptop-move', SORT_AT, 0.7, GLIDE) } as CSSProperties)
                  }
                >
                  <Photo src={ITEMS[item].src} className="size-[84px] shrink-0 rounded-lg" style={gone} />
                  <div className="min-w-0 leading-snug" style={gone}>
                    <div className="text-[14px]">{name}</div>
                    <div className="text-[17px] font-bold">{ITEMS[item].price}</div>
                  </div>
                  {score && (
                    <b
                      className={`absolute left-4 top-4 rounded-md px-1.5 py-0.5 text-[12.5px] ${
                        score >= 80 ? 'bg-[#0b6b49] text-white' : 'bg-white text-[#6d6c76]'
                      }`}
                      style={play('laptop-pop', SCORE_AT + i * 0.08, 0.3)}
                    >
                      {score}%
                    </b>
                  )}
                  {item === 0 && (
                    <span
                      className="absolute inset-0 rounded-xl ring-[3px] ring-[#0b6b49]"
                      style={play('laptop-fade', score ? MATCHED_AT : CHOOSE_AT, 0.2)}
                    />
                  )}
                  {item === 0 && (
                    <b
                      className={`absolute bottom-4 left-4 ${CHIP} ${gone ? 'bg-ink text-white' : AMBER}`}
                      style={play('laptop-pop', DOWN_AT[brand] || SOLD_AT, 0.3)}
                    >
                      {gone ? 'Removed' : 'Sold'}
                    </b>
                  )}
                  {item === 0 && !score && <Cursor className="left-[150px] top-[58px] z-20" style={point(CHOOSE_AT, CHOOSE_AT + 0.4)} />}
                </div>
              );
            })}
          </ShopCard>
        ))}
        {['left-[249px]', 'left-[525px]'].map((left) => (
          <span
            key={left}
            className={`absolute top-[106px] z-20 grid size-9 place-items-center rounded-full bg-[#0b6b49] text-white ring-4 ring-white ${left}`}
            style={play('laptop-pop', LINKED_AT, 0.35)}
          >
            <Icon name="link" className="size-[20px]" />
          </span>
        ))}
      </div>
      <div
        className="flex h-14 shrink-0 items-center gap-3 rounded-2xl pl-5 pr-2 text-[17px] font-bold ring-1 ring-black/10"
        style={play('laptop-rise', MATCHED_AT + 0.2)}
      >
        Link these listings?
        <span className="rounded-md bg-[#dff3ea] px-2 py-0.5 text-[13px] font-semibold text-[#0b6b49]">Same item on 3 shops</span>
        <span
          className="relative ml-auto grid h-10 w-[104px] place-items-center rounded-xl bg-[#0b6b49] text-[16px] font-semibold text-white"
          style={play('laptop-press', LINK_AT, 0.3)}
        >
          Link
          <span
            className="absolute inset-0 flex items-center justify-center rounded-xl bg-[#dff3ea] text-[#0b6b49]"
            style={play('laptop-fade', LINKED_AT, 0.25, 'ease')}
          >
            Linked
          </span>
          <Cursor className="left-[60px] top-5 z-20" style={point(LINK_AT, LINK_AT + 0.6)} />
        </span>
      </div>
    </Frame>
  );
}

const AGES = [6, 5, 5, 4, 3, 3, 2, 1];
const REFRESH_AT = 1.3;

function RefreshScene({ onDone }: SceneProps) {
  return (
    <Frame active="Refresh" extra="refresh" seconds={7.8} onDone={onDone}>
      <div className="flex h-11 items-center gap-3">
        <Title from="Your Depop listings" to="8 listings back at the top" at={5.4} className="flex-1 text-[23px]" />
        <span className={`flex h-11 items-center gap-2 rounded-xl px-3.5 text-[14px] font-semibold ${OUTLINE}`}>
          <i className="size-2 rounded-full bg-[#0b8a5c]" />
          Auto-Refresh every 6 hours
        </span>
        <Button presses={[REFRESH_AT]}>Refresh All</Button>
      </div>
      <ListingGrid>
        {ITEMS.map((item, i) => {
          const at = REFRESH_AT + 0.6 + (ITEMS.length - 1 - i) * 0.4;
          return (
            <ListingCard key={item.name} item={item} brands={['depop']}>
              <Steps
                className="left-2 top-2"
                steps={[
                  [`${AGES[i]} days ago`, 0, 'bg-white text-[#55555f]'],
                  ['Just now', at, MINT],
                ]}
              />
              <span
                className="absolute inset-0 rounded-xl ring-[3px] ring-[#0b6b49]"
                style={both(play('laptop-fade', at, 0.15), play('laptop-out', at + 0.5, 0.4, 'ease'))}
              />
            </ListingCard>
          );
        })}
      </ListingGrid>
    </Frame>
  );
}

const RELIST_AT = 3.15;

function PickScene({
  onDone,
  active,
  from,
  to,
  button,
  steps,
  brands,
}: SceneProps & { active: string; from: string; to: string; button: ReactNode; steps: [string, string]; brands: Brand[] }) {
  return (
    <Frame active={active} seconds={8.8} onDone={onDone} over={<Cursor className="laptop-cursor left-0 top-0" />}>
      <div className="flex h-11 items-center gap-3 text-[15px] font-semibold">
        <Title from={from} to={to} at={6.8} className="flex-1 text-[23px]" />
        <span
          className="flex h-11 items-center gap-2.5 rounded-xl bg-[#0b6b49] pl-5 pr-3 text-white"
          style={play('laptop-press', RELIST_AT, 0.3)}
        >
          {button}
          <PickCount />
        </span>
      </div>
      <ListingGrid>
        {ITEMS.map((item, i) => {
          const at = RELIST_AT + 0.7 + i * 0.8;
          return (
            <ListingCard key={item.name} item={item} brands={[brands[i % brands.length]]}>
              {i < PICK_AT.length && (
                <>
                  <span className="absolute inset-0 rounded-xl ring-[3px] ring-[#0b6b49]" style={play('laptop-fade', PICK_AT[i], 0.15)} />
                  <Tick delay={PICK_AT[i]} className="absolute left-2 top-2" />
                  <Steps
                    className="left-11 top-[10px]"
                    steps={[
                      ['Waiting', RELIST_AT + 0.3, 'bg-white text-[#55555f]'],
                      [steps[0], at, AMBER],
                      [steps[1], at + 0.7, MINT],
                    ]}
                  />
                </>
              )}
            </ListingCard>
          );
        })}
      </ListingGrid>
    </Frame>
  );
}

function RelistScene({ onDone }: SceneProps) {
  return (
    <PickScene
      onDone={onDone}
      active="Relist"
      from="Pick the listings to relist"
      to="3 listings relisted as new"
      button="Relist"
      steps={['Relisting', 'Relisted']}
      brands={['depop', 'vinted']}
    />
  );
}

function BackupScene({ onDone }: SceneProps) {
  return (
    <PickScene
      onDone={onDone}
      active="My Listings"
      from="Pick the listings to back up"
      to="3 listings saved with their photos"
      button={
        <>
          <Icon name="cloud" className="size-5" />
          Save to Cloud
        </>
      }
      steps={['Saving', 'Saved']}
      brands={['depop', 'vinted', 'ebay']}
    />
  );
}

const FILL_AT = 1;
const CREATE_AT = 3.4;
const FIELD = `flex items-center rounded-xl px-3.5 text-[14.5px] font-semibold ${OUTLINE}`;
const FILLED: [label: string, value: string, box: string][] = [
  ['Title', ITEMS[2].name, 'h-10'],
  ['Description', 'Brown western belt with a longhorn buckle. Worn twice.', 'h-[62px] leading-tight'],
  ['Category', 'Men, Accessories, Belts', 'h-10'],
];

function CreateListingScene({ onDone }: SceneProps) {
  return (
    <Frame active="My Listings" seconds={8.4} onDone={onDone}>
      <div className="flex h-11 items-center gap-3">
        <Title from="Create listing" to="3 drafts made, one on each shop" at={6.3} className="flex-1 text-[23px]" />
        <Button presses={[CREATE_AT]}>Create listings</Button>
      </div>
      <div className="flex min-h-0 flex-1 gap-4 text-left">
        <div className="grid w-[200px] shrink-0 grid-cols-2 content-start gap-2.5">
          <div className={`relative col-span-2 aspect-square rounded-2xl ${OUTLINE}`}>
            <Photo src={ITEMS[2].src} className="size-full rounded-2xl" />
            <b className={`absolute left-2.5 top-2.5 bg-white ${CHIP} ${OUTLINE}`}>Cover</b>
          </div>
          {[0, 1].map((i) => (
            <span key={i} className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-black/15 text-[26px] text-[#8b8a94]">
              +
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div className="flex h-9 items-center justify-between text-[16px] font-bold">
            Details
            <Button presses={[FILL_AT]} className="h-9 px-3.5 text-[13.5px]">
              <Icon name="sparkle" className="size-4" />
              Auto-fill
            </Button>
          </div>
          {FILLED.map(([label, value, box], i) => (
            <div key={label}>
              <div className={`mb-1 text-[12.5px] ${MUTED}`}>{label}</div>
              <div className={`${FIELD} ${box}`}>
                <span style={play('laptop-rise', FILL_AT + 0.5 + i * 0.3)}>{value}</span>
              </div>
            </div>
          ))}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              ['Price', ITEMS[2].price],
              ['Condition', 'Very good'],
              ['Size', 'M'],
            ].map(([label, value]) => (
              <div key={label}>
                <div className={`mb-1 text-[12.5px] ${MUTED}`}>{label}</div>
                <div className={`${FIELD} h-10`}>{value}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex w-[262px] shrink-0 flex-col gap-2.5 rounded-2xl p-4 ring-1 ring-black/10">
          <div className="text-[16px] font-bold">Where to list</div>
          {SHOPS.map(({ brand, name }, i) => {
            const at = CREATE_AT + 0.5 + i * 0.7;
            return (
              <div key={brand} className="flex h-[54px] items-center gap-2.5 rounded-xl bg-[#f6f6f8] px-3 text-[14.5px] font-semibold">
                <span className="grid w-9 shrink-0 place-items-center">
                  <Logo brand={brand} size={24} />
                </span>
                <span className="flex-1">{name}</span>
                <span className="relative h-6 w-[96px]">
                  <Steps
                    className="right-0 top-0"
                    steps={[
                      ['Ready', 0, 'bg-white text-[#55555f]'],
                      ['Making', at, AMBER],
                      ['Draft made', at + 0.6, MINT],
                    ]}
                  />
                </span>
              </div>
            );
          })}
          {['Save as drafts', 'Back up to the cloud', 'Link them together'].map((label) => (
            <div key={label} className="mt-1 flex items-center justify-between text-[14px]">
              {label}
              <Switch />
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

const READ_AT = 1.2;
const READ: [label: string, value: string, box: string][] = [
  ['Title', ITEMS[7].name, 'h-10'],
  ['Description', 'Black knit beanie with a white star on the front.', 'h-[62px] leading-tight'],
  ['Category', 'Accessories, Hats, Beanies', 'h-10'],
  ['Colours', 'Black, White', 'h-10'],
];

function AutoFillScene({ onDone }: SceneProps) {
  return (
    <Frame active="My Listings" seconds={7.6} onDone={onDone}>
      <div className="flex h-11 items-center gap-3">
        <Title from="Create listing" to="Filled in from one photo" at={READ_AT + 2.9} className="flex-1 text-[23px]" />
        <Button presses={[READ_AT]}>
          <Icon name="sparkle" className="size-5" />
          Auto-fill
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 gap-5 text-left">
        <div className={`relative w-[400px] shrink-0 rounded-2xl ${OUTLINE}`}>
          <Photo src={ITEMS[7].src} className="size-full rounded-2xl" />
          <Steps
            className="left-3 top-3"
            steps={[
              ['Cover', 0, `bg-white text-ink ${OUTLINE}`],
              ['Reading your photo', READ_AT + 0.3, AMBER],
              ['Filled in', READ_AT + 2.7, MINT],
            ]}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          {READ.map(([label, value, box], i) => (
            <div key={label}>
              <div className={`mb-1 text-[12.5px] ${MUTED}`}>{label}</div>
              <div className={`${FIELD} ${box}`}>
                <span style={play('laptop-rise', READ_AT + 0.9 + i * 0.45)}>{value}</span>
              </div>
            </div>
          ))}
          <div className={`mt-auto text-[13.5px] ${MUTED}`}>Only fills empty fields, so what you typed stays</div>
        </div>
      </div>
    </Frame>
  );
}

const IMPORT_AT = 2.2;

function CsvImportScene({ onDone }: SceneProps) {
  return (
    <Frame active="My Listings" seconds={8.6} onDone={onDone}>
      <div className="flex h-11 items-center gap-3">
        <Title from="Import a CSV" to="8 drafts made on Vinted" at={6.4} className="flex-1 text-[23px]" />
        <span
          className={`flex h-11 items-center gap-2.5 rounded-xl px-3.5 text-[14px] font-semibold ${OUTLINE}`}
          style={play('laptop-rise', 0.5)}
        >
          <Icon name="upload" className="size-[18px]" />
          stock.csv
          <span className={`font-normal ${MUTED}`}>8 items found</span>
        </span>
        <Button presses={[IMPORT_AT]}>Start Import</Button>
      </div>
      <ListingGrid>
        {ITEMS.map((item, i) => {
          const at = IMPORT_AT + 0.6 + i * 0.4;
          return (
            <div key={item.name} className="relative flex min-h-0 flex-col">
              <i className="absolute inset-0 rounded-xl border-2 border-dashed border-black/15" style={play('laptop-out', at, 0.2, 'ease')} />
              <ListingCard item={item} brands={['vinted']} style={{ flex: 1, ...play('laptop-rise', at) }}>
                <b className={`absolute left-2 top-2 ${CHIP} ${MINT}`}>Draft</b>
              </ListingCard>
            </div>
          );
        })}
      </ListingGrid>
    </Frame>
  );
}

const FOLLOWED = ['Mia', 'Jonas', 'Priya', 'Callum', 'Sofia', 'Theo'];
const FOLLOW_AT = 1.6;
const followedAt = (i: number) => FOLLOW_AT + 0.6 + i * 0.6;

function GrowScene({ onDone }: SceneProps) {
  return (
    <Frame active="Grow" extra="users" seconds={8} onDone={onDone}>
      <Title from="Open a shop in your niche" to="Following their followers" at={6} className="text-[23px]" />
      <div className="flex min-h-0 flex-1 gap-4">
        <div className="flex w-[340px] shrink-0 flex-col gap-3 rounded-2xl p-4 text-left ring-1 ring-black/10">
          <div className={`text-[13px] font-semibold ${MUTED}`}>From the page you&rsquo;re on</div>
          <div className="mb-1 flex items-center gap-3">
            <Photo src="/home/items/linen.webp" className="size-14 shrink-0 rounded-full" />
            <div className="leading-tight">
              <div className="text-[17px] font-bold">@similarshop</div>
              <div className={`flex items-center gap-1.5 text-[13px] ${MUTED}`}>
                <Logo brand="depop" size={16} />
                A shop in your niche
              </div>
            </div>
          </div>
          {[
            ['Followers', '2,410'],
            ['Following', '318'],
          ].map(([label, count], i) => (
            <div key={label} className="flex h-[68px] items-center gap-2 rounded-xl px-3.5 ring-1 ring-black/10">
              <div className="flex-1 leading-tight">
                <div className={`text-[13px] ${MUTED}`}>{label}</div>
                <b className="text-[19px]">{count}</b>
              </div>
              <span className={`grid h-10 place-items-center rounded-xl px-3 text-[14px] font-semibold ${OUTLINE}`}>Unfollow</span>
              <Button presses={i ? [] : [FOLLOW_AT]} className="h-10 px-4 text-[14px]">
                Follow
              </Button>
            </div>
          ))}
          <div className={`mt-auto flex h-12 items-center justify-between rounded-xl px-3.5 text-[14.5px] font-semibold ${MINT}`}>
            Followed today
            <span className="relative grid h-7 w-8 place-items-center text-[17px]">
              0
              {FOLLOWED.map((name, i) => (
                <b key={name} className="absolute inset-0 grid place-items-center bg-[#dff3ea]" style={play('laptop-pop', followedAt(i), 0.3)}>
                  {i + 1}
                </b>
              ))}
            </span>
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-2xl p-4 text-left ring-1 ring-black/10">
          <div className="mb-1 text-[16px] font-bold">Activity Log</div>
          {FOLLOWED.map((name, i) => (
            <div
              key={name}
              className="flex h-[52px] items-center gap-3 rounded-xl bg-[#f6f6f8] px-3 text-[14.5px]"
              style={play('laptop-rise', followedAt(i))}
            >
              <span className="grid size-8 place-items-center rounded-full bg-ink text-[13px] font-bold text-white">{name[0]}</span>
              <span className="flex-1">
                Followed <b>{name}</b>
              </span>
              <Tick delay={followedAt(i) + 0.15} className="scale-75" />
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

const DROPS: { item: number; brand: Brand; to: string; floor: string }[] = [
  { item: 0, brand: 'depop', to: '£43.20', floor: '£38.00' },
  { item: 1, brand: 'vinted', to: '£20.00', floor: '£20.00' },
  { item: 2, brand: 'depop', to: '£23.40', floor: '£20.00' },
  { item: 3, brand: 'vinted', to: '£27.00', floor: '£24.00' },
  { item: 4, brand: 'depop', to: '£16.20', floor: '£14.00' },
];
const RUN_AT = 1.5;

function PriceDropsScene({ onDone }: SceneProps) {
  return (
    <Frame active="Price Drops" extra="clock" seconds={7.8} onDone={onDone}>
      <div className="flex h-11 items-center gap-3 text-[15px] font-semibold">
        <Title from="Set a drop and a minimum" to="Prices dropped, minimums kept" at={5.6} className="flex-1 text-[23px]" />
        Run price drops
        <Switch at={RUN_AT} />
      </div>
      <div className="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[#f6f6f8] px-4 text-[14.5px]">
        Drop
        <b className={`rounded-lg bg-white px-2.5 py-1 ${OUTLINE}`}>10%</b>
        every
        <b className={`rounded-lg bg-white px-2.5 py-1 ${OUTLINE}`}>7 days</b>
        down to
        <b className={`rounded-lg bg-white px-2.5 py-1 ${OUTLINE}`}>your minimum</b>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        {DROPS.map(({ item, brand, to, floor }, i) => {
          const at = RUN_AT + 0.9 + i * 0.6;
          return (
            <Row key={item} item={item} brand={brand} sub={`Minimum ${floor}`}>
              {to === floor && (
                <b className={`${CHIP} ${AMBER}`} style={play('laptop-pop', at + 0.2, 0.3)}>
                  At minimum
                </b>
              )}
              <s className="text-[14px] text-[#85848e]" style={play('laptop-fade', at, 0.3, 'ease')}>
                {ITEMS[item].price}
              </s>
              <span className="w-[68px] text-right text-[17px] font-bold">
                <Swap at={at} to={to} end>
                  {ITEMS[item].price}
                </Swap>
              </span>
            </Row>
          );
        })}
      </div>
    </Frame>
  );
}

const SHELVES: { name: string; count: number; cards: [item: number, days: number][] }[] = [
  { name: 'Dead', count: 8, cards: [[0, 64], [3, 58], [5, 51]] },
  { name: 'Stale', count: 6, cards: [[1, 41], [6, 37]] },
  { name: 'Slow', count: 4, cards: [[2, 24], [4, 21]] },
  { name: 'Price dropped', count: 0, cards: [] },
];
const CUT_AT = 1.8;
const SHELF_STEP = 205.5;
const CARD_STEP = 110;

function DeadStockScene({ onDone }: SceneProps) {
  return (
    <Frame active="Analytics" seconds={7.4} onDone={onDone}>
      <div className="flex h-11 items-center gap-3">
        <Title from="18 listings aren&rsquo;t selling" to="Price dropped, 17 left to clear" at={4.4} className="flex-1 text-[23px]" />
        <span className={`text-[14px] ${MUTED}`}>£420 tied up, oldest 64 days</span>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-4 gap-3 text-left">
        {SHELVES.map(({ name, count, cards }, shelf) => (
          <div key={name} className="flex flex-col gap-2.5 rounded-2xl bg-[#f6f6f8] p-2.5">
            <div className="flex justify-between px-1 text-[14px] font-bold">
              {name}
              <span className={MUTED}>
                {shelf % 3 ? count : (
                  <Swap at={CUT_AT + 0.8} to={shelf ? 1 : count - 1} end>
                    {count}
                  </Swap>
                )}
              </span>
            </div>
            {cards.map(([item, days], i) => {
              const first = !shelf && !i;
              return (
                <div
                  key={item}
                  className={`rounded-xl bg-white p-2.5 ring-1 ring-black/10 ${first ? 'relative z-10' : ''}`}
                  style={
                    shelf
                      ? undefined
                      : ({
                          '--x': first ? `${SHELF_STEP * 3}px` : '0px',
                          '--y': first ? '0px' : `${-CARD_STEP}px`,
                          ...play('laptop-move', CUT_AT + (first ? 0.5 : 0.9), 0.9, GLIDE),
                        } as CSSProperties)
                  }
                >
                  <div className="flex items-center gap-2.5">
                    <Photo src={ITEMS[item].src} className="size-11 shrink-0 rounded-lg" />
                    <div className="min-w-0 leading-tight">
                      <div className="truncate text-[13px]">{ITEMS[item].name}</div>
                      <b className="block text-[13px]">
                        {first ? <Swap at={CUT_AT + 0.3} to="£43.20">{ITEMS[item].price}</Swap> : ITEMS[item].price}
                      </b>
                      <div className={`text-[12px] ${MUTED}`}>{days} days</div>
                    </div>
                  </div>
                  <div className="mt-2 grid h-7 grid-cols-3 gap-1.5 text-[12px] font-semibold">
                    <span
                      className={`relative grid place-items-center rounded-lg ${OUTLINE}`}
                      style={first ? play('laptop-press', CUT_AT, 0.3) : undefined}
                    >
                      -10%
                      {first && <Cursor className="left-1/2 top-1/2 z-20" style={point(CUT_AT, CUT_AT + 0.5)} />}
                    </span>
                    <span className={`grid place-items-center rounded-lg ${OUTLINE}`}>Relist</span>
                    <span className={`grid place-items-center rounded-lg ${OUTLINE}`}>Delete</span>
                  </div>
                </div>
              );
            })}
            {!cards.length && (
              <div className={`mt-[122px] px-1 text-[12.5px] ${MUTED}`} style={play('laptop-fade', CUT_AT + 1.4, 0.4, 'ease')}>
                Rests here for 7 days
              </div>
            )}
          </div>
        ))}
      </div>
    </Frame>
  );
}

const INCOMING: { item: number; brand: Brand; offer: string; share: number }[] = [
  { item: 0, brand: 'depop', offer: '£44.00', share: 92 },
  { item: 1, brand: 'vinted', offer: '£20.00', share: 91 },
  { item: 2, brand: 'depop', offer: '£18.00', share: 69 },
  { item: 3, brand: 'vinted', offer: '£28.00', share: 93 },
];
const MINIMUM = 90;

function AutoAcceptScene({ onDone }: SceneProps) {
  return (
    <Frame active="Offers" seconds={7.6} onDone={onDone}>
      <Title from="Checking your offers every 10 min" to="3 offers accepted for you" at={5.5} className="text-[23px]" />
      <div className="flex min-h-0 flex-1 gap-4">
        <div className="flex w-[240px] shrink-0 flex-col gap-3 rounded-2xl p-4 text-left ring-1 ring-black/10">
          <div className="mb-1 flex items-center justify-between text-[16px] font-bold">
            Auto-Accept
            <Switch />
          </div>
          {[
            ['Minimum offer', `${MINIMUM}% of price`],
            ['Price floor', '£10.00'],
            ['Check every', '10 min'],
          ].map(([label, value]) => (
            <div key={label}>
              <div className={`mb-1 text-[13px] ${MUTED}`}>{label}</div>
              <div className={`flex h-11 items-center rounded-xl px-3.5 text-[15px] font-semibold ${OUTLINE}`}>{value}</div>
            </div>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {INCOMING.map(({ item, brand, offer, share }, i) => (
            <Row key={item} item={item} brand={brand} at={0.5 + i * 0.25} photo="size-16" sub={`Listed at ${ITEMS[item].price}`}>
              <div className="text-right leading-tight">
                <div className="text-[17px] font-bold">{offer}</div>
                <div className={`text-[12.5px] ${MUTED}`}>{share}% of price</div>
              </div>
              <span className="relative h-6 w-[104px]">
                <Steps
                  className="right-0 top-0"
                  steps={[
                    ['Checking', 1.6, PLAIN],
                    share < MINIMUM ? ['Left for you', 2.5 + i * 0.7, 'bg-ink text-white'] : ['Accepted', 2.5 + i * 0.7, MINT],
                  ]}
                />
              </span>
            </Row>
          ))}
        </div>
      </div>
    </Frame>
  );
}

const LIKED: { item: number; brand: Brand; who: string; to: string }[] = [
  { item: 0, brand: 'vinted', who: '5 likers, 5 offers', to: '£43.20' },
  { item: 1, brand: 'vinted', who: '4 likers, 4 offers', to: '£19.80' },
  { item: 2, brand: 'vinted', who: '2 likers, 2 offers', to: '£23.40' },
  { item: 3, brand: 'ebay', who: '6 watchers, 1 offer', to: '£27.00' },
];
const SCAN_AT = 1.2;
const SEND_AT = 4.2;

function SendOffersScene({ onDone }: SceneProps) {
  return (
    <Frame active="Send Offers" extra="send" seconds={8.4} onDone={onDone}>
      <div className="flex h-11 items-center gap-3">
        <Title from="Find who liked your items" to="12 offers sent" at={6.2} className="flex-1 text-[23px]" />
        <Button presses={[SCAN_AT, SEND_AT]} className="h-11 w-[176px] text-[15px]">
          Scan Likers
          <span className="absolute inset-0 grid place-items-center rounded-xl bg-[#0b6b49]" style={play('laptop-fade', SCAN_AT + 1.6, 0.25, 'ease')}>
            Send 12 offers
          </span>
        </Button>
      </div>
      <div className="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[#f6f6f8] px-4 text-[14.5px]">
        Discount
        <b className={`mr-3 rounded-lg bg-white px-2.5 py-1 ${OUTLINE}`}>10%</b>
        Min price
        <b className={`rounded-lg bg-white px-2.5 py-1 ${OUTLINE}`}>£10.00</b>
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col gap-3">
        <span className={`absolute inset-0 grid place-items-center text-[15px] ${MUTED}`} style={play('laptop-out', SCAN_AT + 0.2, 0.2, 'ease')}>
          Scan to see who liked your items
        </span>
        {LIKED.map(({ item, brand, who, to }, i) => {
          const at = SCAN_AT + 0.6 + i * 0.25;
          return (
            <Row key={item} item={item} brand={brand} at={at} photo="size-16" sub={who}>
              <s className="text-[14px] text-[#85848e]">{ITEMS[item].price}</s>
              <b className="text-[17px]">{to}</b>
              <span className="relative h-6 w-[64px]">
                <Steps
                  className="right-0 top-0"
                  steps={[
                    ['Ready', at + 0.2, PLAIN],
                    ['Sent', SEND_AT + 0.5 + i * 0.35, MINT],
                  ]}
                />
              </span>
            </Row>
          );
        })}
      </div>
    </Frame>
  );
}

const ORDERS: { item: number; brand: Brand; buyer: string }[] = [
  { item: 0, brand: 'depop', buyer: 'Mia' },
  { item: 1, brand: 'vinted', buyer: 'Jonas' },
  { item: 2, brand: 'ebay', buyer: 'Priya' },
];
const PRINT_AT = 2.9;
const BARCODE = 'repeating-linear-gradient(90deg, #1d1a16 0 2px, transparent 2px 5px, #1d1a16 5px 6px, transparent 6px 10px)';

function LabelsScene({ onDone }: SceneProps) {
  return (
    <Frame active="Labels" seconds={8} onDone={onDone}>
      <div className="flex h-11 items-center gap-3">
        <Title from="3 orders to ship" to="3 labels in one PDF" at={5.6} className="flex-1 text-[23px]" />
        <Button presses={[PRINT_AT]}>Print Labels</Button>
      </div>
      <div className="flex min-h-0 flex-1 gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {ORDERS.map(({ item, brand, buyer }, i) => (
            <Row key={item} item={item} brand={brand} className="relative min-h-0 flex-1" photo="size-24" sub={`To ${buyer}, ${ITEMS[item].price}`}>
              <span className="relative h-6 w-[104px]">
                <Steps
                  className="right-0 top-0"
                  steps={[
                    ['To ship', 0, PLAIN],
                    ['Label ready', PRINT_AT + 0.6 + i * 0.5, MINT],
                  ]}
                />
              </span>
              <span className="absolute inset-0 rounded-xl ring-[3px] ring-[#0b6b49]" style={play('laptop-fade', 0.9 + i * 0.6, 0.15)} />
              <Tick delay={0.9 + i * 0.6} className="absolute -left-2 -top-2" />
            </Row>
          ))}
        </div>
        <div className="flex w-[270px] shrink-0 flex-col gap-2.5 rounded-2xl bg-[#f6f6f8] p-3.5 text-left">
          <div className="flex justify-between text-[13.5px] font-bold">
            labels.pdf
            <span className={`font-normal ${MUTED}`}>One merged PDF</span>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-2.5 rounded-lg bg-white p-3 shadow-md">
            {ORDERS.map(({ item, brand, buyer }, i) => (
              <div
                key={item}
                className="flex min-h-0 flex-1 flex-col justify-between rounded-md border-2 border-ink p-2.5"
                style={play('laptop-rise', PRINT_AT + 0.6 + i * 0.5)}
              >
                <div className="flex items-center justify-between text-[14px] font-bold">
                  {buyer}
                  <Logo brand={brand} size={18} />
                </div>
                <div className="h-8" style={{ background: BARCODE }} />
                <div className="truncate text-[11.5px]">{ITEMS[item].name}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Frame>
  );
}

const RESTOCK = { sold: 1.4, repost: 2.6, last: 4.2, hide: 5.2 };
const STOCK: Record<'vinted' | 'depop', { label: string; states: [string, number, string][] }> = {
  vinted: {
    label: 'Stock left',
    states: [
      ['Live', 0, 'bg-white text-[#55555f]'],
      ['Sold', RESTOCK.sold, AMBER],
      ['Reposted', RESTOCK.repost, MINT],
      ['Hidden', RESTOCK.hide, 'bg-ink text-white'],
    ],
  },
  depop: {
    label: 'Quantity',
    states: [
      ['Live', 0, 'bg-white text-[#55555f]'],
      ['Sold out', RESTOCK.last, AMBER],
    ],
  },
};
const FEED: [brand: Brand, text: string, at: number][] = [
  ['vinted', 'Sold on Vinted', RESTOCK.sold],
  ['vinted', 'Reposted on Vinted', RESTOCK.repost],
  ['depop', 'Depop quantity set to 1', RESTOCK.repost + 0.4],
  ['depop', 'Last one sold on Depop', RESTOCK.last],
  ['vinted', 'Vinted listing hidden', RESTOCK.hide],
];

function RestockScene({ onDone }: SceneProps) {
  return (
    <Frame active="Restocker" extra="rotate" seconds={8.4} onDone={onDone}>
      <Title from="One stock count across both shops" to="Sold out, taken down for you" at={6.2} className="text-[23px]" />
      <div className="relative grid min-h-0 flex-1 grid-cols-[232px_232px_1fr] items-start gap-4 text-left">
        {(['vinted', 'depop'] as const).map((brand) => (
          <ShopCard key={brand} brand={brand} className="relative p-3">
            <Photo
              src={ITEMS[7].src}
              className="h-[300px] w-full rounded-xl"
              style={brand === 'vinted' ? play('laptop-remove', RESTOCK.hide, 0.4, 'ease') : undefined}
            />
            <Steps className="left-5 top-5" steps={STOCK[brand].states} />
            <div className="mt-2.5 truncate text-[14.5px]">{ITEMS[7].name}</div>
            <div className="text-[19px] font-bold leading-tight">{ITEMS[7].price}</div>
            <div className={`relative mt-2 flex h-9 items-center rounded-lg bg-[#f6f6f8] px-3 text-[13.5px] ${MUTED}`}>
              {STOCK[brand].label}
              <Steps
                className="right-2 top-1.5 bg-white text-ink"
                steps={[
                  ['2', 0, ''],
                  ['1', brand === 'vinted' ? RESTOCK.sold + 0.2 : RESTOCK.repost + 0.4, ''],
                  ['0', RESTOCK.last + 0.2, ''],
                ]}
              />
            </div>
          </ShopCard>
        ))}
        <span
          className="absolute left-[222px] top-[204px] z-20 grid size-9 place-items-center rounded-full bg-[#0b6b49] text-white ring-4 ring-white"
        >
          <Icon name="link" className="size-[20px]" />
        </span>
        <div className="flex flex-col gap-2 self-stretch rounded-2xl p-4 ring-1 ring-black/10">
          <div className="mb-1 text-[16px] font-bold">Activity</div>
          {FEED.map(([brand, text, at]) => (
            <div key={text} className="flex h-[52px] items-center gap-2.5 rounded-xl bg-[#f6f6f8] px-3 text-[14px]" style={play('laptop-rise', at)}>
              <Logo brand={brand} size={22} />
              {text}
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

const SCENES = {
  crosslist: CrosslistScene,
  createListing: CreateListingScene,
  autoFill: AutoFillScene,
  csvImport: CsvImportScene,
  listings: ListingsScene,
  bulkEdit: BulkEditScene,
  shopDesigner: ShopDesignerScene,
  linking: LinkingScene,
  refresh: RefreshScene,
  relist: RelistScene,
  followBot: GrowScene,
  priceDrops: PriceDropsScene,
  deadStock: DeadStockScene,
  offers: OffersScene,
  autoAccept: AutoAcceptScene,
  autoOffers: SendOffersScene,
  messages: MessagesScene,
  restocker: RestockScene,
  labels: LabelsScene,
  analytics: AnalyticsScene,
  backup: BackupScene,
};

export type ScreenTool = keyof typeof SCENES;

export function ToolScreen({ tool }: { tool: ScreenTool }) {
  return <Stage scenes={[SCENES[tool]]} flat />;
}
