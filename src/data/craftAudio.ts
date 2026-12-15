import type { Lang } from '../i18n/translations';
import type { CraftId } from '../types';

export const DEFAULT_CRAFT_AUDIO_URL = '/audio/default.mp3';

export const CRAFT_AUDIO_MAP: Record<CraftId, Record<Lang, string>> = {
  'al-burqa': {
    en: '/audio/alburqa_eng.mp3',
    ar: '/audio/alburqa_ar.mp3',
  },
  'al-mandoos': {
    en: '/audio/almandoos_eng.mp3',
    ar: '/audio/almandoos_ar.mp3',
  },
  'al-qirba': {
    en: '/audio/alqirba_eng.mp3',
    ar: '/audio/alqirba_ar.mp3',
  },
  bukhoor: {
    en: '/audio/bukhoor_eng.mp3',
    ar: '/audio/bukhoor_ar.mp3',
  },
  dallah: {
    en: '/audio/dallah_eng.mp3',
    ar: '/audio/dallah_ar.mp3',
  },
  'liwa-dates': {
    en: '/audio/dates_eng.mp3',
    ar: '/audio/dates_ar.mp3',
  },
  falconry: {
    en: '/audio/falconrygear_eng.mp3',
    ar: '/audio/falconrygear_ar.mp3',
  },
  kharas: {
    en: '/audio/kharas_eng.mp3',
    ar: '/audio/kharas_ar.mp3',
  },
  khoos: {
    en: '/audio/khoos_eng.mp3',
    ar: '/audio/khoos_ar.mp3',
  },
  mukhallat: {
    en: '/audio/mukhallat_eng.mp3',
    ar: '/audio/mukhallat_ar.mp3',
  },
  'al-sadu': {
    en: '/audio/sadu_eng.mp3',
    ar: '/audio/sadu_ar.mp3',
  },
  tallie: {
    en: '/audio/tallie_eng.mp3',
    ar: '/audio/tallie_ar.mp3',
  },
};

export function getCraftAudioUrl(
  craftId: string,
  lang: Lang = 'en',
  explicitUrl?: string
): string {
  if (explicitUrl && explicitUrl.trim()) {
    return explicitUrl.trim();
  }
  const entry = CRAFT_AUDIO_MAP[craftId as CraftId];
  if (entry) {
    return entry[lang] || DEFAULT_CRAFT_AUDIO_URL;
  }
  return DEFAULT_CRAFT_AUDIO_URL;
}

let cachedAudioVersions: Record<string, string> | null = null;
let audioVersionsPromise: Promise<Record<string, string>> | null = null;

export function preloadCraftAudioVersions(): Promise<Record<string, string>> {
  if (cachedAudioVersions) {
    return Promise.resolve(cachedAudioVersions);
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return Promise.resolve({});
  }
  if (audioVersionsPromise) {
    return audioVersionsPromise;
  }

  audioVersionsPromise = fetch('/api/audio-versions', { cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) return {};
      const data = (await res.json().catch(() => null)) as {
        versions?: Record<string, string>;
      } | null;
      return data?.versions && typeof data.versions === 'object' ? data.versions : {};
    })
    .catch(() => ({}))
    .then((versions) => {
      cachedAudioVersions = versions;
      return versions;
    })
    .finally(() => {
      audioVersionsPromise = null;
    });

  return audioVersionsPromise;
}

function appendVersionToken(url: string, versions: Record<string, string>): string {
  if (!url.startsWith('/audio/')) return url;
  const filename = url.slice('/audio/'.length).split('?')[0].toLowerCase();
  const version = versions[filename];
  if (!version) return url;
  return `${url.split('?')[0]}?v=${encodeURIComponent(version)}`;
}

export function getCachedVersionedAudioUrl(url: string): string | null {
  if (!cachedAudioVersions) return null;
  return appendVersionToken(url, cachedAudioVersions);
}

export async function resolveVersionedAudioUrl(url: string): Promise<string> {
  if (cachedAudioVersions) {
    return appendVersionToken(url, cachedAudioVersions);
  }
  const timeoutPromise = new Promise<Record<string, string>>((resolve) => {
    window.setTimeout(() => resolve({}), 250);
  });
  const versions = await Promise.race([preloadCraftAudioVersions(), timeoutPromise]);
  return appendVersionToken(url, versions);
}
