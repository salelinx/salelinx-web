import type { ReactNode } from 'react';
import { GLYPH, type Brand } from '@/components/BrandWordmark';
import { Icon } from '@/components/Icon';

const ITEMS = {
  hoodie: { name: 'Black Graphic Hoodie', price: '£48', src: '/products/black-hoodie.jpg' },
  grey: { name: 'Grey Graphic Hoodie', price: '£34', src: '/products/grey-hoodie.jpg' },
  hat: { name: 'Fur Trapper Hat', price: '£22', src: '/products/trapper-hat.jpg' },
  belt: { name: 'Western Belt', price: '£26', src: '/products/western-belt.jpg' },
  shades: { name: 'Black Sunglasses', price: '£30', src: '/products/black-sunglasses.jpg' },
  sport: { name: 'Sport Shades', price: '£24', src: '/products/sport-sunglasses.jpg' },
  star: { name: 'Star Beanie', price: '£15', src: '/products/star-beanie.jpg' },
  white: { name: 'White Star Beanie', price: '£16', src: '/products/white-star-beanie.jpg' },
  greyStar: { name: 'Grey Star Beanie', price: '£16', src: '/products/grey-star-beanie.jpg' },
  union: { name: 'Union Jack Beanie', price: '£16', src: '/products/union-jack-beanie.jpg' },
  cat: { name: 'Cat Ring', price: '£18', src: '/products/cat-ring.jpg' },
  kitten: { name: 'Blue Eyed Cat Ring', price: '£24', src: '/products/kitten-ring.jpg' },
  paw: { name: 'Paw Print Ring', price: '£10', src: '/products/paw-ring.jpg' },
  face: { name: 'Sad Face Ring', price: '£12', src: '/products/face-ring.jpg' },
  band: { name: 'Star Band Ring', price: '£14', src: '/products/star-band-ring.jpg' },
  bat: { name: 'Bat Ring', price: '£12', src: '/products/bat-ring.jpg' },
  jade: { name: 'Jade Band Ring', price: '£14', src: '/products/jade-ring.jpg' },
  amber: { name: 'Amber Resin Ring', price: '£12', src: '/products/amber-ring.jpg' },
  brown: { name: 'Brown Resin Ring', price: '£12', src: '/products/brown-ring.jpg' },
  rings: { name: 'Strawberry Rings', price: '£12', src: '/products/strawberry-rings.jpg' },
  cross: { name: 'Blue Cross Necklace', price: '£15', src: '/products/cross-necklace.jpg' },
  crystal: { name: 'Crystal Cross', price: '£26', src: '/products/crystal-cross.jpg' },
  pearl: { name: 'Pearl Cross Necklace', price: '£14', src: '/products/pearl-cross.jpg' },
  heartCross: { name: 'Blue Heart Cross', price: '£18', src: '/products/blue-heart-cross.jpg' },
  pendant: { name: 'Star Pendant', price: '£18', src: '/products/star-pendant.jpg' },
  heart: { name: 'Pink Heart Pendant', price: '£18', src: '/products/pink-heart.jpg' },
  bracelet: { name: 'Star Chain Bracelet', price: '£30', src: '/products/star-bracelet.jpg' },
  bangle: { name: 'Pearl Bangle', price: '£9', src: '/products/pearl-bangle.jpg' },
};
type Item = keyof typeof ITEMS;

const BRANDS: Brand[] = ['depop', 'vinted', 'ebay'];
const BAR: Record<Brand, string> = { depop: 'bg-depop', vinted: 'bg-vinted', ebay: 'bg-ebay' };
const NOTE = 'text-[13px] text-[#7d766c]';
const CHIP = 'whitespace-nowrap rounded-[7px] px-2 py-0.5 text-[12.5px] font-medium';
const GOOD = 'bg-[#dff3ea] text-[#0b6b49]';
const BUTTON = 'flex h-8 shrink-0 items-center whitespace-nowrap rounded-[9px] px-3 text-[13px] font-semibold';
const PRIMARY = `${BUTTON} bg-[#0b6b49] text-white`;
const OUTLINE = `${BUTTON} ring-1 ring-inset ring-black/15`;

function Img({ src, className }: { src: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- small local picture on a scaled card
  return <img src={src} alt="" loading="lazy" className={`shrink-0 object-cover ${className}`} />;
}

function Photo({ item, className }: { item: Item; className: string }) {
  return <Img src={ITEMS[item].src} className={className} />;
}

function Face({ n, className }: { n: number; className: string }) {
  return <Img src={`/people/seller-${n}.jpg`} className={`rounded-full ${className}`} />;
}

function Glyph({ brand, variant, height }: { brand: Brand; variant: 'mark' | 'wordmark'; height: number }) {
  const { viewBox, d } = GLYPH[brand][variant];
  return (
    <svg viewBox={viewBox} style={{ height }}>
      {d}
    </svg>
  );
}

function Shop({ brand, className = '' }: { brand: Brand; className?: string }) {
  return brand === 'ebay' ? (
    <span className={`grid h-5 shrink-0 place-items-center rounded-md bg-white px-1 ring-1 ring-black/10 ${className}`}>
      <Glyph brand="ebay" variant="wordmark" height={9} />
    </span>
  ) : (
    <span className={`grid size-5 shrink-0 place-items-center rounded-md [&_path]:fill-white ${BAR[brand]} ${className}`}>
      <Glyph brand={brand} variant="mark" height={12} />
    </span>
  );
}

function Tick({ className = '' }: { className?: string }) {
  return (
    <span className={`grid size-5 shrink-0 place-items-center rounded-full bg-[#0b6b49] ${className}`}>
      <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 12.5 4 4 8-9" />
      </svg>
    </span>
  );
}

function ShopCard({ brand, className, children }: { brand: Brand; className: string; children: ReactNode }) {
  return (
    <div className={`shrink-0 overflow-hidden rounded-[13px] ring-1 ring-black/10 ${className}`}>
      <div className={`grid h-[30px] place-items-center ${BAR[brand]} ${brand === 'ebay' ? '[&_path]:fill-ink' : '[&_path]:fill-white'}`}>
        <Glyph brand={brand} variant="wordmark" height={15} />
      </div>
      <div className="relative p-2">{children}</div>
    </div>
  );
}

function Row({ className = 'ring-1 ring-black/10', children }: { className?: string; children: ReactNode }) {
  return <div className={`flex items-center gap-2.5 rounded-xl px-2.5 py-[7px] ${className}`}>{children}</div>;
}

const TOGGLE = (
  <span className="flex h-6 w-10 shrink-0 justify-end rounded-full bg-[#0b6b49] p-[3px]">
    <i className="size-[18px] rounded-full bg-white" />
  </span>
);

const MONTHS = [
  [10, 12, 2], [11, 13, 2], [12, 14, 3], [11, 13, 3], [14, 16, 4], [13, 16, 4],
  [12, 13, 3], [14, 14, 5], [16, 17, 5], [17, 20, 6], [20, 22, 7], [20, 21, 8],
];

export const TOOL_DEMOS = {
  crosslist: (
    <div className="flex items-center justify-center gap-2.5">
      <ShopCard brand="vinted" className="w-[132px]">
        <Photo item="union" className="h-[124px] w-full rounded-lg" />
        <div className="mt-1.5 text-xs">Union Jack Beanie</div>
        <b className="text-[15px]">£16</b>
      </ShopCard>
      <svg viewBox="0 0 56 210" className="w-14" fill="none" stroke="#0b6b49" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 105C36 105 18 52 44 52M4 105C36 105 18 158 44 158" strokeDasharray="1 8" />
        <path d="m40 44 9 8-9 8M40 150l9 8-9 8" />
      </svg>
      <div className="grid gap-2.5">
        {(['depop', 'ebay'] as const).map((brand) => (
          <ShopCard key={brand} brand={brand} className="w-[132px]">
            <Photo item="union" className="h-[58px] w-full rounded-lg" />
            <Tick className="absolute right-0.5 top-0.5" />
          </ShopCard>
        ))}
      </div>
    </div>
  ),
  listings: (
    <>
      <div className="mb-2.5 flex items-center gap-1.5">
        <span className={`${CHIP} bg-ink text-white`}>All</span>
        {['Depop', 'Vinted', 'eBay'].map((shop) => (
          <span key={shop} className={`${CHIP} bg-black/5`}>{shop}</span>
        ))}
        <span className={`${NOTE} ml-auto`}>142 listings</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {(['hoodie', 'jade', 'belt', 'greyStar', 'heartCross', 'cross', 'amber', 'bat'] as const).map((item, i) => (
          <div key={item} className="relative">
            <Photo item={item} className="h-[86px] w-full rounded-[9px] ring-1 ring-black/5" />
            <Shop brand={BRANDS[i % 3]} className="absolute right-1 top-1" />
            <b className="absolute bottom-1 left-1 rounded-md bg-white px-1.5 text-[11.5px]">{ITEMS[item].price}</b>
          </div>
        ))}
      </div>
    </>
  ),
  bulkEdit: (
    <div className="grid gap-[7px]">
      {([['grey', 'depop', '£30.60'], ['pendant', 'vinted', '£16.20'], ['paw', 'ebay', '£9.00']] as const).map(([item, brand, price]) => (
        <Row key={item}>
          <Tick />
          <Photo item={item} className="size-[38px] rounded-lg" />
          <span className="min-w-0 flex-1 truncate font-medium">{ITEMS[item].name}</span>
          <Shop brand={brand} />
          <s className={NOTE}>{ITEMS[item].price}</s>
          <b className="w-12 text-right text-[#0b6b49]">{price}</b>
        </Row>
      ))}
      <div className="mt-1 flex items-center gap-2">
        <span className={OUTLINE}>Decrease by</span>
        <span className={`${OUTLINE} w-16`}>10%</span>
        <span className={`${PRIMARY} ml-auto`}>Apply to 24</span>
      </div>
    </div>
  ),
  relist: (
    <div className="flex items-center justify-center gap-3.5 text-center text-[13px]">
      <div>
        <Photo item="hat" className="h-[150px] w-32 rounded-xl opacity-45 grayscale" />
        <div className={`${NOTE} mt-2`}>94 days ago</div>
      </div>
      <Icon name="refresh" className="size-11 shrink-0 text-[#0b6b49]" />
      <div>
        <Photo item="hat" className="h-[150px] w-32 rounded-xl ring-[3px] ring-[#0b6b49]" />
        <div className="mt-2 font-semibold text-[#0b6b49]">Listed just now</div>
      </div>
    </div>
  ),
  refresh: (
    <div className="grid gap-1.5">
      {([['bangle', 'Just now'], ['face', '1 min ago'], ['brown', '2 min ago']] as const).map(([item, when], i) => (
        <Row key={item} className={i ? undefined : 'ring-2 ring-[#0b6b49]'}>
          <Photo item={item} className="size-[38px] rounded-lg" />
          <span className="flex-1 font-medium">{ITEMS[item].name}</span>
          <span className={i ? NOTE : 'text-[13px] font-semibold text-[#0b6b49]'}>{when}</span>
        </Row>
      ))}
      <div className="mt-1 flex items-center gap-1.5">
        <span className={`${NOTE} mr-1`}>Every</span>
        {['4h', '6h', '8h', '12h', '24h'].map((every) => (
          <span key={every} className={`${CHIP} ${every === '6h' ? 'bg-ink text-white' : 'bg-black/5'}`}>{every}</span>
        ))}
      </div>
    </div>
  ),
  restocker: (
    <div className="flex items-center justify-center gap-2.5">
      {BRANDS.map((brand, i) => (
        <ShopCard key={brand} brand={brand} className="w-28">
          <Photo item="kitten" className={`h-32 w-full rounded-lg ${i ? 'opacity-40 grayscale' : ''}`} />
          <span className="absolute inset-0 grid place-items-center">
            <span className={`rounded-[9px] px-3 py-1 text-[13.5px] font-semibold text-white ${i ? 'bg-ink' : 'bg-[#0b6b49]'}`}>
              {i ? 'Removed' : 'Sold'}
            </span>
          </span>
        </ShopCard>
      ))}
    </div>
  ),
  priceDrops: (
    <div className="flex items-end gap-4">
      <Photo item="shades" className="size-24 rounded-xl" />
      <div className="flex flex-1 items-end gap-1.5 text-center">
        {([['£30', 150, 'Today', 'bg-ink'], ['£27', 122, 'Day 7', 'bg-ink'], ['£24', 94, 'Day 14', 'bg-ink/60'], ['£21', 66, 'Minimum', 'bg-[#0b6b49]']] as const).map(
          ([price, height, when, bg]) => (
            <div key={price} className="flex-1">
              <b className={`text-[15px] ${when === 'Minimum' ? 'text-[#0b6b49]' : ''}`}>{price}</b>
              <div className={`my-1 rounded-lg ${bg}`} style={{ height }} />
              <span className="text-[11.5px] text-[#7d766c]">{when}</span>
            </div>
          ),
        )}
      </div>
    </div>
  ),
  deadStock: (
    <div className="grid gap-[7px]">
      <div className="mb-1 flex items-baseline gap-2">
        <b className="text-[34px] leading-tight tracking-tight text-[#c2321c]">£186</b>
        <span className={NOTE}>tied up in 9 quiet listings</span>
      </div>
      {([['band', '94 days, 2 views'], ['crystal', '71 days, no likes']] as const).map(([item, why]) => (
        <Row key={item}>
          <Photo item={item} className="size-[42px] rounded-lg" />
          <span className="flex-1 font-medium">
            {ITEMS[item].name}
            <span className={`${NOTE} block font-normal`}>{why}</span>
          </span>
          <span className={OUTLINE}>Cut 10%</span>
          <span className={PRIMARY}>Relist</span>
        </Row>
      ))}
    </div>
  ),
  offers: (
    <div className="grid gap-[7px]">
      {([['bracelet', 'depop', '£27'], ['rings', 'vinted', '£10'], ['cat', 'ebay', '£16']] as const).map(([item, brand, offer], i) => (
        <Row key={item}>
          <Photo item={item} className="size-11 rounded-lg" />
          <Shop brand={brand} />
          <span className="flex-1">
            <b className="text-[17px]">{offer}</b> <s className={NOTE}>{ITEMS[item].price}</s>
          </span>
          {i > 0 && <span className={OUTLINE}>Counter</span>}
          <span className={i ? PRIMARY : `${BUTTON} ${GOOD}`}>{i ? 'Accept' : 'Accepted'}</span>
        </Row>
      ))}
    </div>
  ),
  autoOffers: (
    <div className="flex items-center gap-4">
      <div className="relative">
        <Photo item="sport" className="h-[170px] w-[130px] rounded-xl ring-1 ring-black/10" />
        <span className={`${CHIP} absolute bottom-2 left-2 bg-white shadow-md`}>
          <span className="text-[#e0245e]">&hearts;</span> 4 likes
        </span>
      </div>
      <div className="grid flex-1 gap-[7px]">
        {[1, 4, 3, 5].map((n) => (
          <div key={n} className="flex items-center gap-2.5">
            <Face n={n} className="size-[34px]" />
            <span className="flex-1 font-semibold">£21.60</span>
            <span className={`${CHIP} ${GOOD}`}>Offer sent</span>
          </div>
        ))}
      </div>
    </div>
  ),
  messages: (
    <div className="grid gap-2">
      {([['Mia', 3, 'Is this still available?'], ['Jonas', 2, 'What size is it?'], ['Priya', 5, 'Can you post it today?']] as const).map(([name, n, text], i) => (
        <Row key={name} className={i ? undefined : 'ring-2 ring-ink'}>
          <Face n={n} className="size-10" />
          <span className="flex-1">
            <b className="block">{name}</b>
            <span className="text-muted">{text}</span>
          </span>
          <Shop brand={BRANDS[i]} />
        </Row>
      ))}
    </div>
  ),
  labels: (
    <div className="relative h-[216px]">
      {([['evri.png', 'left-[26px] top-5 -rotate-[9deg]'], ['dhl.svg', 'left-[196px] top-3.5 rotate-[5deg]'], ['royal-mail.png', 'left-[110px] top-1 -rotate-2']] as const).map(([file, place]) => (
        <div key={file} className={`absolute h-44 w-[150px] rounded-lg bg-white p-3.5 shadow-lg ring-1 ring-black/10 ${place}`}>
          <Img src={`/brand/${file}`} className="h-[26px] max-w-[84px] !object-contain" />
          <i className="mb-1.5 mt-2.5 block h-[5px] w-4/5 rounded-sm bg-black/15" />
          <i className="block h-[5px] w-[55%] rounded-sm bg-black/15" />
          <i className="tool-barcode mt-5 block h-[52px]" />
        </div>
      ))}
      <span className="absolute inset-x-0 bottom-0 mx-auto flex h-10 w-max items-center rounded-[10px] bg-[#0b6b49] px-[18px] text-[14.5px] font-semibold text-white shadow-lg">
        Print 12 labels, one PDF
      </span>
    </div>
  ),
  analytics: (
    <>
      <div className="flex items-end justify-between">
        <div>
          <span className={NOTE}>Net profit, last 12 months</span>
          <div className="text-[38px] font-[650] leading-none tracking-tight">£29,004</div>
        </div>
        <span className="flex gap-2 pb-1">
          {BRANDS.map((brand) => (
            <Shop key={brand} brand={brand} />
          ))}
        </span>
      </div>
      <div className="mt-3 flex h-[142px] items-end gap-[7px]">
        {MONTHS.map((month, i) => (
          <div key={i} className="flex flex-1 flex-col-reverse overflow-hidden rounded-t-[5px]">
            {BRANDS.map((brand, b) => (
              <i key={brand} className={BAR[brand]} style={{ height: month[b] * 2.85 }} />
            ))}
          </div>
        ))}
      </div>
    </>
  ),
  followBot: (
    <div className="grid grid-cols-3 justify-items-center gap-y-3.5">
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <div key={n} className="relative grid justify-items-center gap-[7px]">
          <Face n={n} className="size-[66px]" />
          {n < 5 && <Tick className="absolute right-0 top-[46px] ring-[3px] ring-white" />}
          <span className={`${CHIP} ${n < 5 ? 'bg-black/5' : 'bg-ink text-white'}`}>{n < 5 ? 'Following' : 'Follow'}</span>
        </div>
      ))}
    </div>
  ),
  shopDesigner: (
    <div className="relative grid grid-cols-4 gap-2">
      {(['grey', 'greyStar', null, 'belt', 'pendant', 'shades', 'hat', 'jade'] as const).map((item) =>
        item ? (
          <Photo key={item} item={item} className="h-[100px] w-full rounded-[10px] ring-1 ring-black/5" />
        ) : (
          <i key="gap" className="h-[100px] rounded-[10px] border-2 border-dashed border-black/25" />
        ),
      )}
      <div className="absolute left-[188px] top-[30px] rotate-[5deg]">
        <Photo item="white" className="h-[104px] w-[92px] rounded-[10px] shadow-xl" />
        <svg viewBox="0 0 24 24" className="absolute left-[62px] top-[78px] w-[30px] drop-shadow-md">
          <path d="M5 2.5v17l4.6-4.3 2.9 6.6 3-1.3-2.9-6.5h6.3z" fill="#111" stroke="#fff" strokeWidth={1.5} />
        </svg>
      </div>
    </div>
  ),
  linking: (
    <div className="flex items-center justify-center">
      {BRANDS.map((brand, i) => (
        <div key={brand} className="flex items-center">
          {i > 0 && (
            <span className="z-10 -mx-[5px] grid size-[34px] place-items-center rounded-full bg-[#0b6b49] text-white">
              <Icon name="link" className="size-[18px]" />
            </span>
          )}
          <ShopCard brand={brand} className="w-[106px]">
            <Photo item="pearl" className="h-[118px] w-full rounded-lg" />
            <b className="mt-1 block text-[15px]">£14</b>
          </ShopCard>
        </div>
      ))}
    </div>
  ),
  createListing: (
    <div className="flex items-center gap-4">
      <Photo item="heart" className="h-[170px] w-[130px] rounded-xl ring-1 ring-black/10" />
      <div className="grid flex-1 gap-[7px]">
        <span className="font-medium">
          {ITEMS.heart.name} <b className="ml-1">{ITEMS.heart.price}</b>
        </span>
        {BRANDS.map((brand) => (
          <Row key={brand}>
            <Shop brand={brand} />
            <span className={`${CHIP} ${GOOD} ml-auto`}>Draft made</span>
          </Row>
        ))}
      </div>
    </div>
  ),
  autoFill: (
    <div className="flex items-center gap-4">
      <div className="relative">
        <Photo item="star" className="h-[170px] w-[130px] rounded-xl ring-1 ring-black/10" />
        <span className={`${CHIP} ${GOOD} absolute bottom-2 left-2 flex items-center gap-1 shadow-md`}>
          <Icon name="sparkle" className="size-3.5" />
          Auto-fill
        </span>
      </div>
      <div className="grid flex-1 gap-[7px]">
        {[
          ['Title', ITEMS.star.name],
          ['Category', 'Hats, Beanies'],
          ['Colours', 'Black, White'],
        ].map(([label, value]) => (
          <Row key={label} className="block ring-1 ring-black/10">
            <span className={`block ${NOTE}`}>{label}</span>
            <span className="font-medium">{value}</span>
          </Row>
        ))}
      </div>
    </div>
  ),
  csvImport: (
    <div className="grid gap-[7px]">
      <Row className="bg-black/5">
        <Icon name="upload" className="size-5 shrink-0" />
        <span className="flex-1 font-semibold">stock.csv</span>
        <span className={NOTE}>142 items found</span>
      </Row>
      {(['white', 'sport', 'cat'] as const).map((item) => (
        <Row key={item}>
          <Photo item={item} className="size-[38px] rounded-lg" />
          <span className="min-w-0 flex-1 truncate font-medium">{ITEMS[item].name}</span>
          <Shop brand="vinted" />
          <span className={`${CHIP} ${GOOD}`}>Draft</span>
        </Row>
      ))}
    </div>
  ),
  backup: (
    <div className="grid gap-[7px]">
      {([['hoodie', 'depop'], ['hat', 'vinted'], ['belt', 'ebay']] as const).map(([item, brand]) => (
        <Row key={item}>
          <Photo item={item} className="size-[38px] rounded-lg" />
          <span className="min-w-0 flex-1 truncate font-medium">{ITEMS[item].name}</span>
          <Shop brand={brand} />
          {TOGGLE}
        </Row>
      ))}
      <span className={`${NOTE} mt-1 flex items-center gap-2`}>
        <Icon name="cloud" className="size-[18px] shrink-0 text-[#0b6b49]" />
        Photos and details saved to your account
      </span>
    </div>
  ),
} satisfies Record<string, ReactNode>;

export type Tool = keyof typeof TOOL_DEMOS;
