'use client';

import { useState, type ReactNode } from 'react';

// Nothing loads from YouTube until the click: the iframe alone pulls in about a megabyte of script.
export function YouTubeVideo({
  id,
  label,
  className,
  poster = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
  children,
}: { id: string; label: string; className: string; poster?: string; children?: ReactNode }) {
  const [playing, setPlaying] = useState(false);

  return playing ? (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1&cc_load_policy=0`}
      title={label}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      className={`aspect-video w-full ${className}`}
    />
  ) : (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={label}
      className={`group @container relative grid aspect-video w-full place-items-center bg-cover bg-center ${className}`}
      style={{ backgroundImage: `url(${poster})` }}
    >
      {children}
      <span className="grid size-12 place-items-center rounded-full bg-ink text-white transition-opacity group-hover:opacity-85 sm:size-20">
        <svg viewBox="0 0 24 24" className="size-5 sm:size-8" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
      </span>
    </button>
  );
}
