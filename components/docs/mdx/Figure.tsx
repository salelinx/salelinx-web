import type { ReactNode } from 'react';

export function Figure({
  src,
  alt,
  caption,
  children,
}: {
  src?: string;
  alt?: string;
  caption?: string;
  children?: ReactNode;
}) {
  return (
    <figure className="my-6">
      <div className="overflow-x-auto rounded-2xl bg-cream [&>svg]:min-w-xl">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt ?? ''} className="block w-full" />
        ) : (
          children
        )}
      </div>
      {caption ? (
        <figcaption className="mt-2 text-center text-xs text-muted">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
