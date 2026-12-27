import Image from 'next/image';
import { ShopBlocks } from '@/components/home/ShopBlocks';

export function AuthSplit({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center py-8 lg:min-h-[calc(100svh-4.75rem)]">
      <div className="mx-auto grid w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-3xl bg-cream sm:rounded-[30px] lg:min-h-[660px] lg:max-w-5xl lg:grid-cols-2">
        {children}
        <div aria-hidden className="relative hidden place-items-center pb-12 lg:grid">
          <ShopBlocks className="absolute inset-0" cell="items-end pb-8" unit="4px" />
          <Image
            src="/home/phone.webp"
            alt=""
            width={1843}
            height={3444}
            sizes="320px"
            quality={90}
            className="hero-phone relative h-[min(72%,600px)] w-auto"
          />
        </div>
      </div>
    </div>
  );
}
