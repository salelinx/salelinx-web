import { getImageProps } from 'next/image';
import { ShopBlocks } from '@/components/home/ShopBlocks';

export function AuthSplit({ children }: { children: React.ReactNode }) {
  const { props } = getImageProps({
    alt: '',
    src: '/home/tall-left.webp',
    width: 3840,
    height: 2419,
    sizes: '1100px',
    quality: 90,
  });
  return (
    <div className="flex items-center py-8 lg:min-h-[calc(100svh-4.75rem)]">
      <div className="mx-auto grid w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-3xl bg-cream sm:rounded-[30px] lg:min-h-[640px] lg:max-w-5xl lg:grid-cols-2">
        {children}
        <div aria-hidden className="relative hidden lg:block">
          <ShopBlocks className="absolute inset-0" cell="items-end pb-8" unit="4px" />
          {/* The image is the whole hero canvas; these offsets frame its one phone. */}
          <div className="absolute left-1/2 top-[46%] aspect-[275/504] h-[min(68%,560px)] -translate-x-1/2 -translate-y-1/2">
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- both come from getImageProps */}
            <img {...props} className="hero-phone absolute left-[-21.8%] top-[-21.2%] h-auto w-[363.6%] max-w-none" />
          </div>
        </div>
      </div>
    </div>
  );
}
