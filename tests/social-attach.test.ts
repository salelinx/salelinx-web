import { describe, expect, it } from 'vitest';
import { attachRequest } from '../lib/social/attach';

describe('attachRequest', () => {
  it('takes a video name, its size and the post it belongs to', () => {
    expect(
      attachRequest({
        attach: 'story_4k.mp4',
        bytes: '117964800',
        post: '0b5c1f3e-7a2d-4c1e-9f00-1a2b3c4d5e6f',
      }),
    ).toEqual({
      name: 'story_4k.mp4',
      bytes: 117964800,
      type: 'video/mp4',
      postId: '0b5c1f3e-7a2d-4c1e-9f00-1a2b3c4d5e6f',
    });
  });

  it('reads a MOV as QuickTime', () => {
    expect(attachRequest({ attach: 'clip.MOV' })?.type).toBe('video/quicktime');
  });

  it('refuses anything but an MP4 or MOV name', () => {
    expect(attachRequest({})).toBeNull();
    expect(attachRequest({ attach: 'notes.txt' })).toBeNull();
    expect(attachRequest({ attach: `${'a'.repeat(130)}.mp4` })).toBeNull();
  });

  it('drops a bad size, type or post id rather than trusting it', () => {
    expect(
      attachRequest({ attach: 'a.mp4', bytes: '-4', type: 'text/html', post: '1; drop' }),
    ).toEqual({ name: 'a.mp4', bytes: null, type: 'video/mp4', postId: null });
  });
});
