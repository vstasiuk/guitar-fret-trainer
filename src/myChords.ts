import type { Language } from './music.ts';

export type MyChordsBookmark = { url: string; title: string };

export function myChordsSearchUrl(language: Language) {
  const locale = language === 'uk' || language === 'de' ? language : 'en';
  return `https://mychords.net/${locale}/search`;
}

export function parseMyChordsBookmark(address: string, name: string): MyChordsBookmark | undefined {
  const source = address.trim();
  if (source.length > 2048 || !/^https:\/\/(?:www\.)?mychords\.net\//iu.test(source) || /[\s\\]/u.test(source)) return;

  try {
    const url = new URL(source);
    if (url.protocol !== 'https:' || !['mychords.net', 'www.mychords.net'].includes(url.hostname)
      || url.username || url.password || url.port) return;
    const path = url.pathname.replace(/\/+$/u, '');
    if (!path || /^\/(?:uk|en|de|ru)(?:\/search)?$|^\/search$/iu.test(path)) return;
    const slug = decodeURIComponent(path.split('/').at(-1) ?? '')
      .replace(/\.html?$/iu, '').replace(/^\d+[-_]/u, '').replace(/[-_]+/gu, ' ').trim();
    const title = name.trim() || slug;
    if (!title || title.length > 160) return;
    return { url: 'https://mychords.net' + path, title };
  } catch {
    return;
  }
}
