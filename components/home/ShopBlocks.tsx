import { BrandWordmark } from '@/components/BrandWordmark';

const SHOPS = [
  { brand: 'depop', tone: 'bg-depop [&_path]:fill-white', height: 4.6 },
  { brand: 'vinted', tone: 'bg-vinted [&_path]:fill-white', height: 5.7 },
  { brand: 'ebay', tone: 'bg-ebay [&_path]:fill-white', height: 5.9 },
] as const;

export function ShopBlocks({
  className,
  cell,
  unit,
}: {
  className: string;
  cell: string;
  unit: string;
}) {
  return (
    <div dir="ltr" className={`grid grid-cols-3 ${className}`}>
      {SHOPS.map(({ brand, tone, height }) => (
        <div key={brand} className={`flex justify-center ${tone} ${cell}`}>
          <BrandWordmark brand={brand} variant="wordmark" height={`calc(${height} * ${unit})`} />
        </div>
      ))}
    </div>
  );
}
