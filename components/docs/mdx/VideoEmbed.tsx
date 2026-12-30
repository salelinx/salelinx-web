'use client';

export function VideoEmbed({
  src,
  poster,
  caption,
}: {
  src: string;
  poster?: string;
  caption?: string;
}) {
  return (
    <figure className="my-6">
      <div className="overflow-hidden rounded-2xl bg-cream">
        <video
          src={src}
          poster={poster}
          className="block w-full"
          controls
          playsInline
          preload="metadata"
        />
      </div>
      {caption ? (
        <figcaption className="mt-2 text-center text-xs text-muted">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
