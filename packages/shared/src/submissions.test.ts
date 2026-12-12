import { describe, expect, it } from 'vitest';
import { appealCreateSchema, parseVideoLink, submissionCreateSchema } from './submissions';

describe('parseVideoLink (S4a·!)', () => {
  it.each([
    [
      'https://www.tiktok.com/@maria.clips/video/7441234567890123456?is_from_webapp=1',
      { platform: 'tiktok', videoId: '7441234567890123456', shortCode: null },
      'https://www.tiktok.com/@maria.clips/video/7441234567890123456',
    ],
    [
      'tiktok.com/@maria.clips/video/7441234567890123456',
      { platform: 'tiktok', videoId: '7441234567890123456', shortCode: null },
      'https://www.tiktok.com/@maria.clips/video/7441234567890123456',
    ],
    [
      'https://vm.tiktok.com/ZMh7AbCdE/',
      { platform: 'tiktok', videoId: null, shortCode: 'ZMh7AbCdE' },
      'https://vm.tiktok.com/ZMh7AbCdE/',
    ],
    [
      'https://www.tiktok.com/t/ZTabc123/',
      { platform: 'tiktok', videoId: null, shortCode: 'ZTabc123' },
      'https://www.tiktok.com/t/ZTabc123/',
    ],
    [
      'https://www.instagram.com/reel/C9xYz_12-AB/?igsh=abc',
      { platform: 'instagram', videoId: 'C9xYz_12-AB', shortCode: null },
      'https://www.instagram.com/reel/C9xYz_12-AB/',
    ],
    [
      'instagram.com/maria.clips/reels/C9xYz_12-AB',
      { platform: 'instagram', videoId: 'C9xYz_12-AB', shortCode: null },
      'https://www.instagram.com/reel/C9xYz_12-AB/',
    ],
  ])('entiende %s', (input, expected, url) => {
    expect(parseVideoLink(input)).toEqual({ ...expected, url });
  });

  it.each([
    '',
    'hola',
    'https://www.youtube.com/shorts/abc123',
    'https://www.tiktok.com/@maria.clips',
    'https://www.tiktok.com/@maria.clips/photo/7441234567890123456',
    'https://tiktok.com.malo.com/@maria.clips/video/7441234567890123456',
    'https://www.instagram.com/maria.clips/',
    'ftp://www.tiktok.com/@maria.clips/video/7441234567890123456',
    `https://www.tiktok.com/@a/video/${'1'.repeat(3000)}`,
  ])('no acepta %s', (input) => {
    expect(parseVideoLink(input)).toBeNull();
  });
});

describe('esquemas de Publicar', () => {
  it('el envío pide trabajo, link y reglas marcadas', () => {
    const campaignId = '0193b5a0-1111-7000-8000-aaaaaaaaaaaa';
    expect(
      submissionCreateSchema.safeParse({ campaignId, url: 'x', confirmedRuleIds: [] }).success,
    ).toBe(true);
    expect(submissionCreateSchema.safeParse({ campaignId, url: '' }).success).toBe(false);
  });

  it('la apelación lleva un motivo del mapa y un comentario opcional', () => {
    expect(appealCreateSchema.safeParse({ reason: 'royalty_free_music' }).success).toBe(true);
    expect(appealCreateSchema.safeParse({ reason: 'otra' }).success).toBe(false);
    expect(appealCreateSchema.safeParse({ reason: 'other', note: 'x'.repeat(501) }).success).toBe(
      false,
    );
  });
});
