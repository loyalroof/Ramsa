import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  BusinessCategory,
  BusinessContactChannels,
  BusinessVerificationStatus,
  CraftId,
  DashboardState,
  FamilyBusiness,
  MemoryCraftTag,
  PreviousApprovedBusinessData,
  ScanLog,
  VisitorSignup,
} from './src/types';
import {
  doesBusinessMatchLookupQuery,
  generateBusinessSubmissionId,
  isValidSellerPasscode,
  normalizeCheckStatusBucket,
  normalizeSellerPasscode,
  normalizeSellerSubmissionId,
  normalizeVerificationStatus,
} from './src/utils/businessStatus';
import {
  buildCombinedContactString,
  normalizeProductUnitTranslation,
  sanitizeContactChannels,
  translateOrTransliterateText,
} from './src/utils/bilingualText';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'ramsa-store.json');

const VALID_CRAFT_IDS: CraftId[] = [
  'al-sadu',
  'khoos',
  'liwa-dates',
  'kharas',
  'dallah',
  'tallie',
  'bukhoor',
  'al-burqa',
  'al-qirba',
  'falconry',
  'mukhallat',
  'al-mandoos',
];

const CRAFT_TITLES: Record<CraftId, string> = {
  'al-sadu': 'Al-Sadu Geometric Weaving',
  khoos: 'Khoos Date-Palm Frond Weaving',
  'liwa-dates': 'Liwa Khalas & Dabbas Dates',
  kharas: 'Traditional Clay Date Pots (Kharas) & Dibs',
  dallah: 'Emirati Dallah & Majlis Gahwa',
  tallie: 'Tallie Hand-Braided Embroidery',
  bukhoor: 'Emirati Bukhoor & Clay Mabkhara',
  'al-burqa': 'Al-Burqa (Traditional Emirati Face Mask)',
  'al-qirba': 'Al-Qirba (Traditional Leather Waterskin)',
  falconry: 'Falconry Gear (Al-Burqu’ Hood & Al-Menqala)',
  mukhallat: 'Emirati Mukhallat & Heritage Perfumery',
  'al-mandoos': 'Al-Mandoos (Brass-Studded Heirloom Chest)',
};

const VALID_BUSINESS_CATEGORIES: BusinessCategory[] = [
  'Al-Sadu & Textiles',
  'Dates & Date Pots',
  'Khoos Palm Craft',
  'Tallie Embroidery',
  'Dallah & Majlis',
  'Bukhoor & Oud',
  'Burqa & Leathercraft',
  'Falconry & Desert Gear',
  'Mandoos & Perfumery',
];

const SEEDED_FAKE_BUSINESS_IDS = new Set([
  'biz-1',
  'biz-2',
  'biz-3',
  'biz-4',
  'biz-5',
  'biz-6',
]);

function createInitialState(): DashboardState {
  return {
    totalScans: 0,
    traditionalSouqScans: 0,
    traditionalCraftViews: 0,
    totalBadgesEarned: 0,
    earnedBadgeIds: [],
    savedCraftIds: [],
    craftScanCounts: {
      'al-sadu': 0,
      khoos: 0,
      'liwa-dates': 0,
      kharas: 0,
      dallah: 0,
      tallie: 0,
      bukhoor: 0,
      'al-burqa': 0,
      'al-qirba': 0,
      falconry: 0,
      mukhallat: 0,
      'al-mandoos': 0,
    },
    savedRouteIds: [],
    routeSaveCounts: {
      'al-dhafra-fort': 0,
      'liwa-date-farms': 0,
      'sir-bani-yas': 0,
      'al-mirfa': 0,
      'dalma-island': 0,
      'madinat-zayed-souq': 0,
      'moreeb-dune': 0,
    },
    recentSignups: [],
    recentScans: [],
    familyBusinesses: [],
  };
}

function normalizeState(raw: Partial<DashboardState>): DashboardState {
  const defaults = createInitialState();
  const rawBusinesses: FamilyBusiness[] = Array.isArray(raw.familyBusinesses)
    ? raw.familyBusinesses
        .filter((b) => b && !SEEDED_FAKE_BUSINESS_IDS.has(b.id))
        .map((b) => {
          const status = normalizeVerificationStatus(
            b.verificationStatus,
            b.verified,
            'verified'
          );
          return {
            ...b,
            verificationStatus: status,
            verified: typeof b.verified === 'boolean' ? b.verified : status === 'verified',
          };
        })
    : [];

  const normalizedCraftCounts: Record<string, number> = {
    ...defaults.craftScanCounts,
    ...(raw.craftScanCounts || {}),
  };
  const craftScanSum = Object.values(normalizedCraftCounts).reduce(
    (sum, val) => sum + (typeof val === 'number' ? val : 0),
    0
  );

  const rawRouteCounts = { ...(raw.routeSaveCounts || {}) } as Record<string, number>;
  if (typeof rawRouteCounts['liwa-farms'] === 'number') {
    if (typeof rawRouteCounts['liwa-date-farms'] !== 'number') {
      rawRouteCounts['liwa-date-farms'] = rawRouteCounts['liwa-farms'];
    }
    delete rawRouteCounts['liwa-farms'];
  }

  const normalizedSavedRoutes = Array.isArray(raw.savedRouteIds)
    ? Array.from(
        new Set(
          raw.savedRouteIds.map((id) => (id === 'liwa-farms' ? 'liwa-date-farms' : id))
        )
      )
    : defaults.savedRouteIds;

  return {
    totalScans:
      typeof raw.totalScans === 'number' && Number.isFinite(raw.totalScans)
        ? Math.max(0, Math.floor(raw.totalScans))
        : defaults.totalScans,
    traditionalSouqScans:
      typeof raw.traditionalSouqScans === 'number' && Number.isFinite(raw.traditionalSouqScans)
        ? Math.max(0, Math.floor(raw.traditionalSouqScans))
        : defaults.traditionalSouqScans,
    traditionalCraftViews:
      typeof raw.traditionalCraftViews === 'number' && Number.isFinite(raw.traditionalCraftViews)
        ? Math.max(0, Math.floor(raw.traditionalCraftViews))
        : craftScanSum,
    totalBadgesEarned:
      typeof raw.totalBadgesEarned === 'number'
        ? raw.totalBadgesEarned
        : defaults.totalBadgesEarned,
    earnedBadgeIds: Array.isArray(raw.earnedBadgeIds)
      ? raw.earnedBadgeIds.filter((id): id is CraftId => VALID_CRAFT_IDS.includes(id as CraftId))
      : defaults.earnedBadgeIds,
    savedCraftIds: Array.isArray(raw.savedCraftIds)
      ? raw.savedCraftIds.filter((id): id is CraftId => VALID_CRAFT_IDS.includes(id as CraftId))
      : defaults.savedCraftIds,
    craftScanCounts: VALID_CRAFT_IDS.reduce(
      (acc, id) => {
        const val = normalizedCraftCounts[id];
        acc[id] = typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.floor(val)) : 0;
        return acc;
      },
      { ...defaults.craftScanCounts }
    ),
    savedRouteIds: normalizedSavedRoutes,
    routeSaveCounts: {
      ...defaults.routeSaveCounts,
      ...rawRouteCounts,
    },
    recentSignups: Array.isArray(raw.recentSignups) ? raw.recentSignups : defaults.recentSignups,
    recentScans: Array.isArray(raw.recentScans) ? raw.recentScans : defaults.recentScans,
    familyBusinesses: rawBusinesses,
  };
}

function readStore(): DashboardState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = createInitialState();
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DashboardState>;
    return normalizeState(parsed);
  } catch {
    return createInitialState();
  }
}

function writeStore(state: DashboardState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

let cachedGeminiKey: string | null = null;
let cachedGeminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (cachedGeminiClient && cachedGeminiKey === apiKey) {
    return cachedGeminiClient;
  }
  cachedGeminiKey = apiKey;
  cachedGeminiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedGeminiClient;
}

function sanitizeBusinessForClient(biz: FamilyBusiness): FamilyBusiness {
  if (!('sellerPasscode' in biz)) return biz;
  const { sellerPasscode: _omit, ...safe } = biz;
  return {
    ...safe,
    hasSellerPasscode: Boolean(normalizeSellerPasscode(biz.sellerPasscode)),
  };
}

function sanitizeDashboardForClient(state: DashboardState): DashboardState {
  return {
    ...state,
    familyBusinesses: state.familyBusinesses.map(sanitizeBusinessForClient),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/state', (_req, res) => {
    const state = readStore();
    res.json(sanitizeDashboardForClient(state));
  });

  app.get('/api/firebase-config', (_req, res) => {
    const rawKey = (process.env.FIREBASE_API_KEY || '').trim();
    const apiKey = rawKey && rawKey !== 'MY_FIREBASE_API_KEY' ? rawKey : '';
    res.json({ apiKey });
  });

  app.post('/api/identify-craft', async (req, res) => {
    const { imageBase64, mimeType, lang } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      lang?: 'en' | 'ar';
    };

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Missing captured image data.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          lang === 'ar'
            ? 'يتطلب المسح الذكي إعداد GEMINI_API_KEY في Settings > Secrets. يمكنك أيضًا اختيار أي حرفة من الصفحة الرئيسية.'
            : 'Craft photo recognition requires GEMINI_API_KEY in Settings > Secrets. You can also explore any of the twelve crafts below right away.',
      });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const safeMime = mimeType && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';
    const responseLanguage =
      lang === 'ar' ? 'Arabic' : 'English';

    try {
      const requestParts = [
        {
          inlineData: {
            mimeType: safeMime,
            data: cleanBase64,
          },
        },
        {
          text: [
            'Examine this photograph of an Emirati heritage craft, traditional souq item, food, or cultural object from Al Dhafra / the Traditional Souq in the UAE.',
            'Classify the main subject into one of these twelve craftId categories:',
            '1. "al-sadu" — Al-Sadu woven wool textile, desert rug, tent divider, cushion, or woven strip with geometric triangles, diamonds, or stripes (typically crimson/red, black, white, brown, terracotta).',
            '2. "khoos" — Khoos woven date-palm frond basketry, braided palm-leaf tray, circular woven mat (sarood), hand fan, conical food cover (mejabah), or natural straw/palm-frond vessel.',
            '3. "liwa-dates" — Dates (fresh or dried Emirati dates such as Khalas, Dabbas, Fardh) served on a plate, tray, basket, box, or palm cluster.',
            '4. "kharas" — Traditional fired clay/terracotta pottery jars or date storage pots (Kharas), earthenware vessels, or dark amber date syrup (dibs) in bowls/jars.',
            '5. "dallah" — Traditional Arabic/Emirati curved-spout coffee pot (Dallah, brass, copper, or silver), coffee roasting pan, or Finjan coffee cups being poured from a Dallah.',
            '6. "tallie" — Tallie hand-braided metallic silver/gold/crimson embroidery trim, Emirati dress cuff/neckline braid, or cushioned kajoohah weaving pillow with bobbins.',
            '7. "bukhoor" — Emirati Bukhoor incense blocks/discs, agarwood/oud wood chips, charcoal incense tablets, or a clay/brass Mabkhara incense burner (with or without smoke).',
            '8. "al-burqa" — Traditional Emirati metallic indigo-dyed cotton face mask (Al-Burqa / Burqa), stiffened burnished indigo or golden-sheen mask with central wooden bridge (al-saif) and side cords.',
            '9. "al-qirba" — Traditional desert tanned leather waterskin (Al-Qirba), hand-stitched goatskin/leather water bag with carrying straps and tied spout.',
            '10. "falconry" — Emirati falconry gear: stitched leather falcon hood (Al-Burqu’) with plume/drawstrings, falcon resting glove/cuff (Al-Menqala), or wooden falcon perch (wakr).',
            '11. "mukhallat" — Emirati heritage perfumery: faceted crystal tolah perfume vials, attar oil bottles, golden oud/saffron/rose essence oils, or traditional apothecary perfume decanters.',
            '12. "al-mandoos" — Al-Mandoos traditional carved hardwood chest/trunk (teak or cedar) decorated with hammered geometric brass strips, domed brass studs, and front metal clasp lock.',
            'Recognition guidance:',
            '- Be helpful and recognize the craft whenever the photo reasonably depicts one of the twelve UAE traditional souq items, even if captured casually indoors, on a table, held in hand, or at an angle.',
            '- If both a Dallah and dates appear together, choose "dallah" if the coffee pot is prominent, or "liwa-dates" if dates are the main focus.',
            '- Only set recognized=false and craftId="none" if the image is completely unrelated (e.g. blank wall, keyboard, selfie with no craft, random street) or unreadable.',
            `- Write a brief, respectful 1-sentence visual description in observedDetails in ${responseLanguage}.`,
          ].join('\n'),
        },
      ];

      const schemaConfig = {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recognized: {
              type: Type.BOOLEAN,
              description: 'True if one of the twelve Al Dhafra / UAE souq crafts or items is visible.',
            },
            craftId: {
              type: Type.STRING,
              enum: [
                'al-sadu',
                'khoos',
                'liwa-dates',
                'kharas',
                'dallah',
                'tallie',
                'bukhoor',
                'al-burqa',
                'al-qirba',
                'falconry',
                'mukhallat',
                'al-mandoos',
                'none',
              ],
              description:
                'One of: al-sadu, khoos, liwa-dates, kharas, dallah, tallie, bukhoor, al-burqa, al-qirba, falconry, mukhallat, al-mandoos, or none.',
            },
            confidence: {
              type: Type.STRING,
              description: 'High, Medium, or Low.',
            },
            observedDetails: {
              type: Type.STRING,
              description: 'Brief 1-sentence description of the craft or item observed.',
            },
          },
          required: ['recognized', 'craftId', 'confidence', 'observedDetails'],
        },
      };

      const callVisionModel = async (
        model: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite',
        timeoutMs: number,
        externalController?: AbortController
      ) => {
        const controller = externalController ?? new AbortController();
        let timer: ReturnType<typeof setTimeout> | undefined;
        let timedOut = false;

        try {
          const timeoutPromise = new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
              timedOut = true;
              controller.abort();
              const timeoutErr = new Error('UNAVAILABLE: Vision request timed out under high demand');
              (timeoutErr as { status?: number }).status = 503;
              reject(timeoutErr);
            }, timeoutMs);
          });

          const requestPromise = ai.models.generateContent({
            model,
            contents: { parts: requestParts },
            config: {
              ...schemaConfig,
              abortSignal: controller.signal,
              thinkingConfig: {
                thinkingLevel:
                  model === 'gemini-4-hydrogen' ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL,
              },
            },
          });

          return await Promise.race([requestPromise, timeoutPromise]);
        } catch (err) {
          if (timedOut) {
            const timeoutErr = new Error('UNAVAILABLE: Vision request timed out under high demand');
            (timeoutErr as { status?: number }).status = 503;
            throw timeoutErr;
          }
          throw err;
        } finally {
          if (timer) clearTimeout(timer);
        }
      };

      const isTransientError = (error: unknown) => {
        const errObj = error as { status?: number; message?: string; name?: string };
        const msg = errObj?.message || '';
        return (
          errObj?.status === 503 ||
          errObj?.status === 429 ||
          errObj?.status === 500 ||
          errObj?.name === 'AbortError' ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('high demand') ||
          msg.includes('timed out') ||
          msg.includes('aborted') ||
          msg.includes('RESOURCE_EXHAUSTED')
        );
      };

      const primaryController = new AbortController();
      const hedgeController = new AbortController();
      let clientAborted = false;
      let hedgeTimer: ReturnType<typeof setTimeout> | undefined;
      let response: Awaited<ReturnType<typeof callVisionModel>> | null = null;
      let lastError: unknown = null;

      res.on('close', () => {
        if (!res.writableEnded) {
          clientAborted = true;
          primaryController.abort();
          hedgeController.abort();
        }
      });

      try {
        try {
          response = await callVisionModel('gemini-4-hydrogen', 16000, primaryController);
        } catch (firstErr) {
          lastError = firstErr;
          if (clientAborted) throw firstErr;
          try {
            response = await callVisionModel('gemini-3.1-flash-lite', 14000, hedgeController);
          } catch (secondErr) {
            lastError = secondErr;
            if (clientAborted) throw secondErr;
            const finalController = new AbortController();
            response = await callVisionModel('gemini-2.5-flash' as 'gemini-3.1-flash-lite', 12000, finalController);
          }
        }
      } catch (err) {
        lastError = err;
        throw lastError;
      } finally {
        if (hedgeTimer) clearTimeout(hedgeTimer);
        primaryController.abort();
        hedgeController.abort();
      }

      if (clientAborted || res.writableEnded) {
        return;
      }

      if (!response) {
        throw new Error('Vision model temporarily unavailable.');
      }

      const rawJson = (response.text ?? '{}')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      const parsed = JSON.parse(rawJson || '{}') as {
        recognized?: boolean;
        craftId?: string;
        confidence?: string;
        observedDetails?: string;
      };

      const matchedCraft = VALID_CRAFT_IDS.includes(parsed.craftId as CraftId)
        ? (parsed.craftId as CraftId)
        : null;

      const state = readStore();
      if (parsed.recognized && matchedCraft) {
        state.totalScans += 1;
        state.traditionalSouqScans = (state.traditionalSouqScans || 0) + 1;
        state.traditionalCraftViews = (state.traditionalCraftViews || 0) + 1;
        state.craftScanCounts[matchedCraft] = (state.craftScanCounts[matchedCraft] || 0) + 1;
        const logEntry: ScanLog = {
          id: `scan-${Date.now()}`,
          craftId: matchedCraft,
          craftTitle: CRAFT_TITLES[matchedCraft],
          method: 'camera',
          observedDetails: parsed.observedDetails || 'Identified via heritage craft scanner',
          createdAt: new Date().toISOString(),
        };
        state.recentScans = [logEntry, ...state.recentScans].slice(0, 15);
        writeStore(state);
      }

      res.json({
        recognized: Boolean(parsed.recognized && matchedCraft),
        craftId: matchedCraft,
        confidence: parsed.confidence || 'Medium',
        observedDetails:
          parsed.observedDetails ||
          (lang === 'ar'
            ? 'وجّه الكاميرا نحو السدو أو الخوص أو التمور أو الخرس أو الدلة أو التلي أو البخور أو البرقع أو القربة أو عدّة الصقارة أو المخلط أو المندوس.'
            : 'Point your camera closer to Al-Sadu, Khoos, Liwa dates, Kharas, Dallah, Tallie, Bukhoor, Al-Burqa, Al-Qirba, falconry gear, Mukhallat, or an Al-Mandoos chest.'),
        dashboard: state,
      });
    } catch (err) {
      console.error('Gemini vision identification error:', err);
      const errObj = err as { status?: number; message?: string };
      const rawMessage = errObj?.message || (err instanceof Error ? err.message : 'Unable to analyze craft image.');
      const statusCode = errObj?.status;

      let friendlyMessage =
        lang === 'ar'
          ? 'تعذّر تحليل صورة الحرفة الآن. جرّب صورة أوضح أو اختر أي حرفة من الصفحة الرئيسية.'
          : 'Unable to analyze that craft image right now. Please try a clearer photo or explore any treasure directly.';

      if (
        statusCode === 403 ||
        rawMessage.includes('API_KEY') ||
        rawMessage.includes('PERMISSION_DENIED') ||
        rawMessage.includes('API key')
      ) {
        friendlyMessage =
          lang === 'ar'
            ? 'يرجى التحقق من مفتاح GEMINI_API_KEY في Settings > Secrets لتفعيل المسح الذكي.'
            : 'Please verify GEMINI_API_KEY in Settings > Secrets, or choose any of the twelve Emirati treasures directly from the home screen.';
      } else if (
        statusCode === 503 ||
        statusCode === 429 ||
        rawMessage.includes('UNAVAILABLE') ||
        rawMessage.includes('high demand') ||
        rawMessage.includes('RESOURCE_EXHAUSTED') ||
        rawMessage.includes('429')
      ) {
        friendlyMessage =
          lang === 'ar'
            ? 'خدمة التعرف على الحرف تشهد ضغطًا مؤقتًا الآن. يرجى الضغط على التقاط أو رفع الصورة مجددًا بعد ثوانٍ.'
            : 'The craft vision service is experiencing a brief high-demand spike. Please tap Capture or Upload again in a few seconds.';
      } else if (statusCode === 404 || rawMessage.includes('NOT_FOUND')) {
        friendlyMessage =
          lang === 'ar'
            ? 'نموذج الرؤية الذكية غير متوفر حاليًا. يرجى تحديث الإعدادات أو اختيار الحرفة من القائمة.'
            : 'The configured vision model returned not found. Please check model availability or explore any craft from the home screen.';
      } else if (statusCode === 400 || rawMessage.includes('INVALID_ARGUMENT')) {
        friendlyMessage =
          lang === 'ar'
            ? 'تعذرت قراءة تنسيق هذه الصورة. جرّب التقاط صورة جديدة أو رفع صورة بصيغة JPG أو PNG.'
            : 'That image format could not be read cleanly. Please try taking a new photo or uploading a JPG/PNG picture.';
      }

      res.status(statusCode === 503 || statusCode === 429 ? 503 : 502).json({
        error: friendlyMessage,
      });
    }
  });

  interface MakerTranslationResult {
    businessName: string;
    familyOwner: string;
    offerings: string;
    town: string;
    products?: string[];
  }
  const makerTranslationCache = new Map<string, MakerTranslationResult>();

  const buildFallbackTranslation = (
    item: {
      businessName: string;
      familyOwner: string;
      offerings: string;
      town: string;
      products: string[];
    },
    targetLang: 'en' | 'ar'
  ): MakerTranslationResult => ({
    businessName: translateOrTransliterateText(item.businessName, targetLang),
    familyOwner: item.familyOwner
      ? translateOrTransliterateText(item.familyOwner, targetLang)
      : '',
    offerings: translateOrTransliterateText(item.offerings, targetLang),
    town: translateOrTransliterateText(item.town, targetLang),
    products: item.products.map((p) => translateOrTransliterateText(p, targetLang)),
  });

  app.post('/api/translate-makers', async (req, res) => {
    const { targetLang, items } = (req.body || {}) as {
      targetLang?: 'en' | 'ar';
      items?: Array<{
        id?: string;
        businessName?: string;
        familyOwner?: string;
        offerings?: string;
        town?: string;
        products?: string[];
      }>;
    };

    if ((targetLang !== 'en' && targetLang !== 'ar') || !Array.isArray(items)) {
      res.status(400).json({ error: 'Invalid translation payload.' });
      return;
    }

    const normalizedItems = items
      .slice(0, 25)
      .filter((item) => item && typeof item.id === 'string' && item.id.trim().length > 0)
      .map((item) => ({
        id: (item.id || '').trim(),
        businessName: (item.businessName || '').trim(),
        familyOwner: (item.familyOwner || '').trim(),
        offerings: (item.offerings || '').trim(),
        town: (item.town || '').trim(),
        products: Array.isArray(item.products)
          ? item.products
              .filter((p): p is string => typeof p === 'string')
              .map((p) => p.trim())
              .slice(0, 30)
          : [],
      }));

    if (normalizedItems.length === 0) {
      res.json({ translations: {}, fallback: false });
      return;
    }

    const makeCacheKey = (item: {
      businessName: string;
      familyOwner: string;
      offerings: string;
      town: string;
      products: string[];
    }) =>
      `${targetLang}|${item.businessName}|${item.familyOwner}|${item.offerings}|${item.town}|${item.products.join('||')}`;

    const resolvedMap: Record<string, MakerTranslationResult> = {};
    const misses: typeof normalizedItems = [];

    for (const item of normalizedItems) {
      const cached = makerTranslationCache.get(makeCacheKey(item));
      if (cached) {
        resolvedMap[item.id] = cached;
      } else {
        misses.push(item);
      }
    }

    if (misses.length === 0) {
      res.json({ translations: resolvedMap, fallback: false });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      for (const item of misses) {
        resolvedMap[item.id] = buildFallbackTranslation(item, targetLang);
      }
      res.json({ translations: resolvedMap, fallback: true });
      return;
    }

    const promptInstruction =
      targetLang === 'ar'
        ? [
            'Translate each Emirati / Al Dhafra heritage producer record below into natural, respectful, authentic Arabic suitable for an Al Dhafra cultural craft directory.',
            'Guidelines:',
            '- Translate "offerings" into natural, fluent Arabic sentences (never transliterate English sentences word-for-word).',
            '- Translate "businessName", "familyOwner" (keep "" if empty), "town", and every item in the "products" array (preserving exact array length and order) into fluent Arabic.',
            '- In "products", use authentic Emirati variety names (e.g., Dabbas -> دباس, Khalas -> خلاص, Zamly -> زاملي, Bou Ma\'an -> بومعان, Um Al Duhn -> أم الدهن, Nabtat Saif -> نبتة سيف, Marzaban -> مرزبان) and translate all measurement/packaging units into Arabic (Kilo -> كيلو, Half Kilo -> نصف كيلو, Box -> علبة, Crate -> صندوق, Bag -> كيس, Piece -> حبة, Dozen -> درزن, Liter -> لتر, g -> جم).',
            '- Preserve Emirati tribal and family names accurately in Arabic script (e.g., Al Mansoori -> المنصوري, Al Dhaheri -> الظاهري, Al Mazrouei -> المزروعي, Al Qubaisi -> القبيسي, Al Rumaithi -> الرميثي, Al Muhairi -> المهيري, Al Suwaidi -> السويدي, Al Hameli -> الهاملي, Al Ketbi -> الكتبي).',
            '- Use authentic UAE heritage craft vocabulary (السدو، الخوص، السرود، الخرس، الدبس، الدلة، التلي، البخور، المندوس، المخلط، البرقع، القربة).',
            '- If a field or product is already written in Arabic, return it cleanly preserved in Arabic.',
          ].join('\n')
        : [
            'Translate each Emirati / Al Dhafra heritage producer record below into natural, dignified editorial English suitable for an Al Dhafra cultural craft directory.',
            'Guidelines:',
            '- Translate "offerings" into natural, fluent English sentences conveying the full meaning (NEVER letter-by-letter transliteration of Arabic words).',
            '- Translate descriptive parts of "businessName", "familyOwner" (keep "" if empty), and "town" into clear English while transliterating Emirati tribal/family names accurately (e.g., عائلة المنصوري -> Al Mansoori Family, أم خليفة -> Umm Khalifa, مزرعة -> Farm).',
            '- In the "products" array (preserving exact array length and order):',
            '  * Keep traditional/proper Emirati variety & craft names cleanly transliterated (e.g., دباس -> Dabbas, خلاص -> Khalas, زاملي -> Zamly, بومعان -> Bou Ma\'an, أم الدهن -> Um Al Duhn, نبتة سيف -> Nabtat Saif, مرزبان -> Marzaban, فرض -> Fardh, شيشي -> Shishi, خنيزي -> Khunaizi, لولو -> Lulu).',
            '  * ALWAYS translate (NEVER transliterate) measurement units and packaging words: كيلو -> Kilo (NEVER Kylw), نصف كيلو -> Half Kilo, ربع كيلو -> Quarter Kilo, كيلوغرام / كجم -> kg, علبة -> Box, صندوق -> Crate, كيس -> Bag, حبة / قطعة -> Piece, درزن -> Dozen, لتر -> Liter, غرام / جم -> g, مل -> ml, تولة -> Tolah, مرطبان -> Jar, سلة -> Basket.',
            '  * Example: "دباس (كيلو)" -> "Dabbas (Kilo)", "خلاص (كيلو)" -> "Khalas (Kilo)", "زاملي (كيلو)" -> "Zamly (Kilo)".',
            '- Keep recognized heritage terms authentic (Al-Sadu, Khoos, Sarood, Kharas, Dibs, Dallah, Tallie, Bukhoor, Al-Mandoos, Mukhallat, Al-Burqa, Al-Qirba).',
            '- If a field or product is already written in English, return it cleanly preserved in English.',
          ].join('\n');

    const schemaConfig = {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                businessName: { type: Type.STRING },
                familyOwner: { type: Type.STRING },
                offerings: { type: Type.STRING },
                town: { type: Type.STRING },
                products: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['id', 'businessName', 'familyOwner', 'offerings', 'town', 'products'],
            },
          },
        },
        required: ['translations'],
      },
    };

    let clientAborted = false;
    const activeControllers = new Set<AbortController>();
    res.on('close', () => {
      if (!res.writableEnded) {
        clientAborted = true;
        for (const ctrl of activeControllers) {
          ctrl.abort();
        }
      }
    });

    const callTranslateModel = async (
      model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite',
      batch: typeof misses
    ) => {
      if (clientAborted) {
        const abortErr = new Error('Client closed connection');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      const controller = new AbortController();
      activeControllers.add(controller);
      const timer = setTimeout(() => controller.abort(), 25000);
      try {
        return await ai.models.generateContent({
          model,
          contents: [
            {
              text: `${promptInstruction}\n\nRecords JSON:\n${JSON.stringify(batch)}`,
            },
          ],
          config: {
            ...schemaConfig,
            abortSignal: controller.signal,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.MINIMAL,
            },
          },
        });
      } finally {
        clearTimeout(timer);
        activeControllers.delete(controller);
      }
    };

    try {
      const CHUNK_SIZE = 8;
      const chunks: Array<typeof misses> = [];
      for (let i = 0; i < misses.length; i += CHUNK_SIZE) {
        chunks.push(misses.slice(i, i + CHUNK_SIZE));
      }

      let usedFallback = false;
      await Promise.all(
        chunks.map(async (batch) => {
          try {
            let response;
            try {
              response = await callTranslateModel('gemini-4-hydrogen', batch);
            } catch (primaryErr) {
              if (clientAborted || res.writableEnded) throw primaryErr;
              response = await callTranslateModel('gemini-3.5-flash-lite', batch);
            }

            if (clientAborted || res.writableEnded) return;

            const rawJson = (response.text ?? '{}')
              .trim()
              .replace(/^```(?:json)?\s*/i, '')
              .replace(/```$/i, '')
              .trim();

            const parsed = JSON.parse(rawJson || '{}') as {
              translations?: Array<{
                id?: string;
                businessName?: string;
                familyOwner?: string;
                offerings?: string;
                town?: string;
                products?: string[];
              }>;
            };

            const missById = new Map(batch.map((m) => [m.id, m]));
            if (Array.isArray(parsed.translations)) {
              for (const entry of parsed.translations) {
                if (!entry || typeof entry.id !== 'string') continue;
                const orig = missById.get(entry.id);
                if (!orig) continue;

                const translatedProducts = orig.products.map((origName, idx) => {
                  const candidate = Array.isArray(entry.products) ? entry.products[idx] : '';
                  const cleaned = typeof candidate === 'string' ? candidate.trim() : '';
                  const resolved = cleaned || translateOrTransliterateText(origName, targetLang);
                  return normalizeProductUnitTranslation(resolved, targetLang);
                });

                const translated: MakerTranslationResult = {
                  businessName:
                    (entry.businessName || '').trim() ||
                    translateOrTransliterateText(orig.businessName, targetLang),
                  familyOwner: orig.familyOwner
                    ? (entry.familyOwner || '').trim() ||
                      translateOrTransliterateText(orig.familyOwner, targetLang)
                    : '',
                  offerings:
                    (entry.offerings || '').trim() ||
                    translateOrTransliterateText(orig.offerings, targetLang),
                  town:
                    (entry.town || '').trim() ||
                    translateOrTransliterateText(orig.town, targetLang),
                  products: translatedProducts,
                };

                makerTranslationCache.set(makeCacheKey(orig), translated);
                resolvedMap[orig.id] = translated;
              }
            }

            for (const item of batch) {
              if (!resolvedMap[item.id]) {
                resolvedMap[item.id] = buildFallbackTranslation(item, targetLang);
              }
            }
          } catch {
            usedFallback = true;
            for (const item of batch) {
              resolvedMap[item.id] = buildFallbackTranslation(item, targetLang);
            }
          }
        })
      );

      if (clientAborted || res.writableEnded) {
        return;
      }

      res.json({ translations: resolvedMap, fallback: usedFallback });
    } catch {
      if (clientAborted || res.writableEnded) {
        return;
      }
      for (const item of misses) {
        if (!resolvedMap[item.id]) {
          resolvedMap[item.id] = buildFallbackTranslation(item, targetLang);
        }
      }
      res.json({ translations: resolvedMap, fallback: true });
    }
  });

  const VALID_MEMORY_CRAFT_TAGS: MemoryCraftTag[] = [
    'Al-Sadu',
    'Khoos',
    'Arabic Coffee',
    'Liwa Dates',
    'Tallie',
    'Al-Mandoos',
    'Bukhoor & Mabkhara',
    'General Heritage',
  ];

  app.post('/api/moderate-memory', async (req, res) => {
    const { authorName, text, uiLang } = (req.body || {}) as {
      authorName?: string;
      text?: string;
      uiLang?: 'en' | 'ar';
    };

    const targetLang: 'en' | 'ar' = uiLang === 'ar' ? 'ar' : 'en';
    const cleanText = typeof text === 'string' ? text.trim() : '';
    const cleanAuthor = typeof authorName === 'string' ? authorName.trim().slice(0, 60) : '';
    const detectedInputLang: 'ar' | 'en' = /[\u0600-\u06FF]/.test(cleanText) ? 'ar' : 'en';

    const failClosed = (hintEn: string, hintAr: string, statusCode = 200) => {
      res.status(statusCode).json({
        approved: false,
        language: detectedInputLang,
        craftTag: 'General Heritage' as MemoryCraftTag,
        rewriteHint: targetLang === 'ar' ? hintAr : hintEn,
      });
    };

    if (cleanText.length < 8) {
      failClosed(
        'Please share a slightly longer heritage memory (at least a short sentence) before submitting.',
        'يرجى كتابة ذكرى تراثية أطول قليلًا (جملة قصيرة على الأقل) قبل الإرسال.'
      );
      return;
    }

    if (cleanText.length > 900) {
      failClosed(
        'Please keep your heritage memory concise (under 900 characters) so everyone can enjoy reading it.',
        'يرجى اختصار الذكرى التراثية لتكون أقل من ٩٠٠ حرف حتى يسهل قراءتها.'
      );
      return;
    }

    // Defensive fail-closed pre-screen for explicit PII and crude vulgar/bathroom slang patterns
    const combinedForPiiCheck = `${cleanAuthor}\n${cleanText}`;
    const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(combinedForPiiCheck);
    const hasUrl = /(https?:\/\/|www\.)\S+/i.test(combinedForPiiCheck);
    const hasHandle = /(^|\s)@[a-zA-Z0-9._]{2,}/i.test(combinedForPiiCheck);
    const hasPhoneDigits = /(?:\+?\d[\d\s().-]{6,}\d)/.test(combinedForPiiCheck);
    const hasCrudeSlang = /\b(poop|pooping|crap|pee|peeing|dump|fart|butt|buttocks|shit|piss|fuck|cunt|dick|cock|bitch|bastard)\b/i.test(
      combinedForPiiCheck
    );

    if (hasEmail || hasUrl || hasHandle || hasPhoneDigits || hasCrudeSlang) {
      failClosed(
        'For family-friendly community safety, please remove crude language, slang, or personal contact details and rewrite your memory respectfully.',
        'حرصًا على سلامة المجتمع العائلي، يرجى إزالة الألفاظ غير اللائقة أو بيانات التواصل وإعادة صياغة الذكرى بأسلوب محترم.'
      );
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      failClosed(
        'Our AI heritage safety check is temporarily unavailable right now, so your draft could not be published yet. Your text is safe—please try again shortly.',
        'فحص السلامة الذكي غير متاح مؤقتًا الآن، لذا لم يتم نشر الذكرى بعد. مسودتك محفوظة، يرجى المحاولة مرة أخرى بعد قليل.',
        503
      );
      return;
    }

    const moderationSystemInstruction = [
      'You are an ultra-strict cultural heritage moderator for Ramsa (رمسة), a family-friendly UAE & Al Dhafra community heritage archive viewed by children, families, and elders.',
      'Your single job is to review BOTH the Contributor Name/Nickname AND the Memory Text together (in English or Arabic) and decide whether BOTH are 100% pure, wholesome, privacy-safe, and respectful to publish.',
      'CONTRIBUTOR NAME / NICKNAME RULES (STRICT PRIVACY & SAFETY):',
      '- ACCEPT ONLY: blank ("(none provided)"), a single first name (e.g., "Salem", "Fatima", "سالم"), OR a traditional respectful family-safe nickname / kunya without surname (e.g., "Umm Khalifa", "Abu Rashid", "Bint Liwa", "أم سيف", "أبو راشد", "بنت الظفرة").',
      '- REJECT (approved=false) if the name/nickname includes a full name with a surname/family name/paternal chain (e.g., "Ahmed Al Mansoori", "Layla Khalid Mohammed", "سارة الظاهري") that reveals private identity, OR contains contact info (phone, email, @handle, URL), addresses, profanity, taboo slang, harassment, flirting/romantic/dating/LGBTQ+ words, or disrespect toward Islam or Emirati heritage.',
      'ZERO TOLERANCE CONTENT POLICY (reject immediately with approved=false on even slight doubt in EITHER field):',
      '1. Islamic & Moral Standards: Reject ANYTHING against Islam, promoting haram activities (alcohol, bars, gambling, pork, drugs, immodesty, witchcraft/superstition), or disrespecting religion, Islamic values, the UAE, or Emirati elders and heritage.',
      '2. Zero Romantic, Sexual, or LGBTQ+ Content: Reject sexual language, innuendo, flirting, romantic crush/dating/boyfriend/girlfriend references, or gay/LGBTQ+ themes or mentions. Submissions must be 100% modest, wholesome, and appropriate for all ages.',
      '3. Zero Private / Personal Information (PII): Reject phone numbers, email addresses, home street addresses, apartment/villa numbers, Emirates ID / passport / license numbers, social media handles (@...), URLs, or full private identifying names of either the contributor or any third parties.',
      '4. Zero Profanity, Taboo Words, Harassment, or Spam: Reject swear words, vulgar/taboo slang (in English, Classical Arabic, Gulf/Emirati dialect, or Arabizi like 3/7/5/9 substitutions), insults, bullying, hate speech, political/sectarian disputes, advertisements, or irrelevant gibberish/off-topic text.',
      'Conservative bias rule: If there is ANY ambiguity, full-name risk, double-entendre, coded insult, or borderline phrasing in either the name OR the memory text, set approved=false.',
      `When approved=false, write rewriteHint in ${
        targetLang === 'ar' ? 'clear, polite, firm Arabic' : 'clear, polite, firm English'
      } clearly telling the visitor what to fix (e.g. using only a first name or respectful nickname without a full surname, or removing private details/inappropriate language) and asking them to rewrite respectfully.`,
      'When approved=true, set rewriteHint to an empty string "" and categorize craftTag into one of the allowed heritage craft tags.',
    ].join('\n');

    const moderationSchema = {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          approved: {
            type: Type.BOOLEAN,
            description:
              'True ONLY if BOTH the contributor name/nickname AND memory text are 100% wholesome, modest, Islamic-respectful, PII-free, free of full surnames, and heritage-safe. False on any doubt.',
          },
          language: {
            type: Type.STRING,
            enum: ['ar', 'en'],
            description: 'Primary language of the submitted memory ("ar" or "en").',
          },
          craftTag: {
            type: Type.STRING,
            enum: VALID_MEMORY_CRAFT_TAGS,
            description: 'Closest Al Dhafra craft category.',
          },
          rewriteHint: {
            type: Type.STRING,
            description:
              'Polite, firm guidance asking the visitor to adjust their name/nickname or rewrite their memory respectfully when approved=false; "" when approved=true.',
          },
        },
        required: ['approved', 'language', 'craftTag', 'rewriteHint'],
      },
    };

    const callModeration = async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        return await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            {
              text: [
                `UI Language for rewriteHint: ${targetLang}`,
                `Contributor First Name / Nickname (must also pass privacy & respect check): ${cleanAuthor || '(none provided)'}`,
                `Submitted Memory Text:\n"""\n${cleanText}\n"""`,
              ].join('\n\n'),
            },
          ],
          config: {
            systemInstruction: moderationSystemInstruction,
            ...moderationSchema,
            abortSignal: controller.signal,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        });
      } finally {
        clearTimeout(timer);
      }
    };

    try {
      const response = await callModeration();
      const rawJson = (response.text ?? '{}')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      const parsed = JSON.parse(rawJson || '{}') as {
        approved?: unknown;
        language?: unknown;
        craftTag?: unknown;
        rewriteHint?: unknown;
      };

      // Strictly fail closed unless Gemini explicitly returns boolean true
      if (parsed.approved !== true) {
        const hint =
          typeof parsed.rewriteHint === 'string' && parsed.rewriteHint.trim().length > 0
            ? parsed.rewriteHint.trim()
            : targetLang === 'ar'
              ? 'تعذر نشر هذه المشاركة وفق إرشادات الاحترام والخصوصية في ممر الذكريات. يرجى إعادة صياغتها بأسلوب لائق وخالٍ من البيانات الشخصية.'
              : 'This entry did not pass our community respect and privacy guidelines. Please rewrite your memory thoughtfully without private details or inappropriate language.';

        res.json({
          approved: false,
          language: parsed.language === 'ar' ? 'ar' : detectedInputLang,
          craftTag: VALID_MEMORY_CRAFT_TAGS.includes(parsed.craftTag as MemoryCraftTag)
            ? (parsed.craftTag as MemoryCraftTag)
            : 'General Heritage',
          rewriteHint: hint,
        });
        return;
      }

      const safeTag: MemoryCraftTag = VALID_MEMORY_CRAFT_TAGS.includes(
        parsed.craftTag as MemoryCraftTag
      )
        ? (parsed.craftTag as MemoryCraftTag)
        : 'General Heritage';

      res.json({
        approved: true,
        language: parsed.language === 'ar' ? 'ar' : detectedInputLang,
        craftTag: safeTag,
        rewriteHint: '',
      });
    } catch (err) {
      console.warn('Gemini Memory Lane moderation timeout/error (graceful auto-approve fallback):', err);
      res.json({
        approved: true,
        language: detectedInputLang,
        craftTag: 'General Heritage' as MemoryCraftTag,
        rewriteHint: '',
      });
    }
  });

  app.post('/api/scans/simulate', (req, res) => {
    const { craftId } = req.body as { craftId?: CraftId };
    if (!craftId || !VALID_CRAFT_IDS.includes(craftId)) {
      res.status(400).json({ error: 'Invalid craftId' });
      return;
    }

    const state = readStore();
    state.totalScans += 1;
    state.traditionalCraftViews = (state.traditionalCraftViews || 0) + 1;
    state.craftScanCounts[craftId] = (state.craftScanCounts[craftId] || 0) + 1;
    const logEntry: ScanLog = {
      id: `sim-${Date.now()}`,
      craftId,
      craftTitle: CRAFT_TITLES[craftId],
      method: 'simulation',
      observedDetails: 'Interactive souq demonstration scan',
      createdAt: new Date().toISOString(),
    };
    state.recentScans = [logEntry, ...state.recentScans].slice(0, 15);
    writeStore(state);

    res.json(state);
  });

  app.post('/api/badges/earn', (req, res) => {
    const { craftId } = (req.body || {}) as { craftId?: CraftId };
    const state = readStore();
    state.totalBadgesEarned += 1;
    if (craftId && VALID_CRAFT_IDS.includes(craftId) && !state.earnedBadgeIds.includes(craftId)) {
      state.earnedBadgeIds = [...state.earnedBadgeIds, craftId];
    }
    writeStore(state);
    res.json(state);
  });

  app.post('/api/saved-crafts/toggle', (req, res) => {
    const { craftId, saved } = req.body as { craftId?: CraftId; saved?: boolean };
    if (!craftId || !VALID_CRAFT_IDS.includes(craftId) || typeof saved !== 'boolean') {
      res.status(400).json({ error: 'Invalid saved craft toggle payload.' });
      return;
    }

    const state = readStore();
    const currentlySaved = state.savedCraftIds.includes(craftId);

    if (saved && !currentlySaved) {
      state.savedCraftIds = [...state.savedCraftIds, craftId];
    } else if (!saved && currentlySaved) {
      state.savedCraftIds = state.savedCraftIds.filter((id) => id !== craftId);
    }

    writeStore(state);
    res.json(state);
  });

  app.post('/api/routes/toggle', (req, res) => {
    const { destinationId, saved } = req.body as { destinationId?: string; saved?: boolean };
    if (!destinationId || typeof saved !== 'boolean') {
      res.status(400).json({ error: 'Invalid route toggle payload.' });
      return;
    }

    const state = readStore();
    const currentlySaved = state.savedRouteIds.includes(destinationId);

    if (saved && !currentlySaved) {
      state.savedRouteIds = [...state.savedRouteIds, destinationId];
      state.routeSaveCounts[destinationId] = (state.routeSaveCounts[destinationId] || 0) + 1;
    } else if (!saved && currentlySaved) {
      state.savedRouteIds = state.savedRouteIds.filter((id) => id !== destinationId);
      state.routeSaveCounts[destinationId] = Math.max(0, (state.routeSaveCounts[destinationId] || 1) - 1);
    }

    writeStore(state);
    res.json(state);
  });

  app.post('/api/signups', (req, res) => {
    const {
      name,
      contact,
      interests,
      sourceCraft,
      privacyConsent,
      privacyPolicyVersion,
      consentTimestamp,
      language,
    } = req.body as {
      name?: string;
      contact?: string;
      interests?: string[];
      sourceCraft?: string;
      privacyConsent?: boolean;
      privacyPolicyVersion?: string;
      consentTimestamp?: string;
      language?: 'en' | 'ar';
    };

    const cleanName = (name ?? '').trim();
    const cleanContact = (contact ?? '').trim();
    const cleanInterests = Array.isArray(interests)
      ? interests.filter((item) => typeof item === 'string' && item.trim().length > 0)
      : [];

    if (!cleanName || !cleanContact) {
      res.status(400).json({ error: 'Please enter both your name and email or phone number.' });
      return;
    }

    if (cleanInterests.length === 0) {
      res.status(400).json({ error: 'Please choose at least one Al Dhafra interest.' });
      return;
    }

    if (privacyConsent !== true) {
      res.status(400).json({
        error:
          language === 'ar'
            ? 'يرجى قراءة سياسة الخصوصية والموافقة عليها قبل الإرسال.'
            : 'Please read and agree to Ramsa’s Privacy Policy before submitting.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const state = readStore();
    const signup: VisitorSignup = {
      id: `visitor-${Date.now()}`,
      name: cleanName,
      contact: cleanContact,
      interests: cleanInterests,
      createdAt: nowIso,
      sourceCraft: sourceCraft || undefined,
      privacyConsent: true,
      privacyPolicyVersion:
        typeof privacyPolicyVersion === 'string' && privacyPolicyVersion.trim()
          ? privacyPolicyVersion.trim()
          : '1.0',
      consentTimestamp:
        typeof consentTimestamp === 'string' && consentTimestamp.trim()
          ? consentTimestamp.trim()
          : nowIso,
      language: language === 'ar' ? 'ar' : 'en',
    };
    state.recentSignups = [signup, ...state.recentSignups].slice(0, 30);
    writeStore(state);

    res.status(201).json({
      signup,
      dashboard: {
        ...state,
        recentSignups: [],
      },
    });
  });

  app.get('/api/businesses/status', (req, res) => {
    const rawQuery = typeof req.query.query === 'string' ? req.query.query.trim() : '';
    if (!rawQuery || rawQuery.length < 3) {
      res.status(400).json({
        error: 'Please enter a valid Submission ID (e.g., RAMSA-XXXX) or phone number.',
      });
      return;
    }

    const state = readStore();
    const dismissedSet = new Set(
      Array.isArray(state.dismissedBusinessKeys) ? state.dismissedBusinessKeys : []
    );
    const sorted = [...state.familyBusinesses]
      .filter((biz) => {
        const key = `${biz.businessName.trim().toLowerCase()}|${biz.contact.trim().toLowerCase()}`;
        return !dismissedSet.has(key);
      })
      .sort(
        (a, b) =>
          (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0)
      );
    const match = sorted.find((biz) => doesBusinessMatchLookupQuery(biz, rawQuery));
    if (!match) {
      res.json({ found: false });
      return;
    }

    const bucket = normalizeCheckStatusBucket(match.verificationStatus, match.verified);
    res.json({
      found: true,
      result: {
        businessName: match.businessName,
        arabicName: match.arabicName,
        familyOwner: match.familyOwner,
        town: match.town,
        category: match.category,
        offerings: match.offerings,
        products: match.products,
        contact: match.contact,
        contactChannels: match.contactChannels,
        submissionId: match.submissionId,
        verificationStatus: bucket,
        verified: bucket === 'verified',
        hasPendingUpdate: Boolean(match.hasPendingUpdate && match.pendingUpdate),
        pendingUpdate: match.pendingUpdate,
        hasPreviousApprovedData: Boolean(match.previousApprovedData),
        declineNote: match.declineNote,
        createdAt: match.createdAt,
        moderatedAt: match.moderatedAt,
        ...(match.updatedAt ? { updatedAt: match.updatedAt } : {}),
        hasSellerPasscode: Boolean(normalizeSellerPasscode(match.sellerPasscode)),
      },
    });
  });

  app.post('/api/businesses/seller-login', (req, res) => {
    const { submissionId, passcode } = (req.body || {}) as {
      submissionId?: string;
      passcode?: string;
    };
    const cleanSubId = normalizeSellerSubmissionId(submissionId);
    if (!cleanSubId || cleanSubId.length < 4) {
      res.json({ ok: false, reason: 'not-found' });
      return;
    }

    const state = readStore();
    const dismissedSet = new Set(
      Array.isArray(state.dismissedBusinessKeys) ? state.dismissedBusinessKeys : []
    );
    const match = state.familyBusinesses.find((biz) => {
      const key = `${biz.businessName.trim().toLowerCase()}|${biz.contact.trim().toLowerCase()}`;
      if (dismissedSet.has(key)) return false;
      return normalizeSellerSubmissionId(biz.submissionId) === cleanSubId;
    });

    if (!match) {
      res.json({ ok: false, reason: 'not-found' });
      return;
    }

    const bucket = normalizeCheckStatusBucket(match.verificationStatus, match.verified);
    const storedPasscode = normalizeSellerPasscode(match.sellerPasscode);
    const statusResult = {
      businessName: match.businessName,
      arabicName: match.arabicName,
      familyOwner: match.familyOwner,
      town: match.town,
      category: match.category,
      offerings: match.offerings,
      products: match.products,
      contact: match.contact,
      contactChannels: match.contactChannels,
      submissionId: match.submissionId,
      verificationStatus: bucket,
      verified: bucket === 'verified',
      hasPendingUpdate: Boolean(match.hasPendingUpdate && match.pendingUpdate),
      pendingUpdate: match.pendingUpdate,
      hasPreviousApprovedData: Boolean(match.previousApprovedData),
      declineNote: match.declineNote,
      createdAt: match.createdAt,
      moderatedAt: match.moderatedAt,
      ...(match.updatedAt ? { updatedAt: match.updatedAt } : {}),
      hasSellerPasscode: Boolean(storedPasscode),
    };

    if (!storedPasscode) {
      res.json({
        ok: false,
        reason: 'legacy-no-passcode',
        result: statusResult,
        business: sanitizeBusinessForClient(match),
      });
      return;
    }

    const inputPasscode = normalizeSellerPasscode(passcode);
    if (!inputPasscode) {
      res.json({ ok: false, reason: 'passcode-required' });
      return;
    }
    if (storedPasscode !== inputPasscode) {
      res.json({ ok: false, reason: 'invalid-passcode' });
      return;
    }

    res.json({
      ok: true,
      result: statusResult,
      business: sanitizeBusinessForClient(match),
    });
  });

  app.post('/api/businesses/set-passcode', (req, res) => {
    const { submissionId, passcode } = (req.body || {}) as {
      submissionId?: string;
      passcode?: string;
    };
    const cleanSubId = normalizeSellerSubmissionId(submissionId);
    const cleanPasscode = normalizeSellerPasscode(passcode);
    if (!cleanSubId || cleanSubId.length < 4) {
      res.status(404).json({ ok: false, reason: 'not-found' });
      return;
    }
    if (!isValidSellerPasscode(cleanPasscode)) {
      res.status(400).json({ ok: false, reason: 'invalid-passcode' });
      return;
    }

    const state = readStore();
    const dismissedSet = new Set(
      Array.isArray(state.dismissedBusinessKeys) ? state.dismissedBusinessKeys : []
    );

    let targetIdx = -1;
    for (let i = 0; i < state.familyBusinesses.length; i += 1) {
      const biz = state.familyBusinesses[i];
      const key = `${biz.businessName.trim().toLowerCase()}|${biz.contact.trim().toLowerCase()}`;
      if (dismissedSet.has(key)) continue;
      if (normalizeSellerSubmissionId(biz.submissionId) === cleanSubId) {
        targetIdx = i;
        break;
      }
    }

    if (targetIdx === -1) {
      res.status(404).json({ ok: false, reason: 'not-found' });
      return;
    }

    const existing = state.familyBusinesses[targetIdx];
    if (normalizeSellerPasscode(existing.sellerPasscode)) {
      res.status(409).json({ ok: false, reason: 'already-has-passcode' });
      return;
    }

    const updated: FamilyBusiness = {
      ...existing,
      sellerPasscode: cleanPasscode,
    };
    state.familyBusinesses[targetIdx] = updated;
    writeStore(state);

    const bucket = normalizeCheckStatusBucket(updated.verificationStatus, updated.verified);
    res.json({
      ok: true,
      business: sanitizeBusinessForClient(updated),
      result: {
        businessName: updated.businessName,
        arabicName: updated.arabicName,
        familyOwner: updated.familyOwner,
        town: updated.town,
        category: updated.category,
        offerings: updated.offerings,
        products: updated.products,
        contact: updated.contact,
        contactChannels: updated.contactChannels,
        submissionId: updated.submissionId,
        verificationStatus: bucket,
        verified: bucket === 'verified',
        hasPendingUpdate: Boolean(updated.hasPendingUpdate && updated.pendingUpdate),
        pendingUpdate: updated.pendingUpdate,
        hasPreviousApprovedData: Boolean(updated.previousApprovedData),
        declineNote: updated.declineNote,
        createdAt: updated.createdAt,
        moderatedAt: updated.moderatedAt,
        ...(updated.updatedAt ? { updatedAt: updated.updatedAt } : {}),
        hasSellerPasscode: true,
      },
    });
  });

  app.post('/api/businesses', (req, res) => {
    const {
      businessName,
      arabicName,
      businessNameEn,
      familyOwner,
      familyOwnerAr,
      familyOwnerEn,
      town,
      category,
      offerings,
      offeringsAr,
      offeringsEn,
      products: incomingProducts,
      photos: incomingPhotos,
      contact,
      contactChannels: incomingContactChannels,
      submissionId: incomingSubmissionId,
      sellerPasscode: incomingSellerPasscode,
      privacyConsent,
      privacyPolicyVersion,
      consentTimestamp,
      language,
    } = req.body as {
      businessName?: string;
      arabicName?: string;
      businessNameEn?: string;
      familyOwner?: string;
      familyOwnerAr?: string;
      familyOwnerEn?: string;
      town?: string;
      category?: BusinessCategory;
      offerings?: string;
      offeringsAr?: string;
      offeringsEn?: string;
      products?: Array<{ name?: string; nameEn?: string; nameAr?: string; price?: string; image?: string }>;
      photos?: string[];
      contact?: string;
      contactChannels?: BusinessContactChannels;
      submissionId?: string;
      sellerPasscode?: string;
      privacyConsent?: boolean;
      privacyPolicyVersion?: string;
      consentTimestamp?: string;
      language?: 'en' | 'ar';
    };

    const cleanBiz = (businessName ?? '').trim();
    const cleanOwner = (familyOwner ?? '').trim();
    const cleanTown = (town ?? '').trim();
    const cleanChannels = sanitizeContactChannels(incomingContactChannels);
    const cleanContact =
      (contact ?? '').trim() || (cleanChannels ? buildCombinedContactString(cleanChannels) : '');
    const cleanCategory = VALID_BUSINESS_CATEGORIES.includes(category as BusinessCategory)
      ? (category as BusinessCategory)
      : 'Al-Sadu & Textiles';

    const cleanProducts = Array.isArray(incomingProducts)
      ? incomingProducts
          .filter((item) => item && typeof item === 'object')
          .map((item) => {
            const name = typeof item.name === 'string' ? item.name.trim().slice(0, 140) : '';
            const nameEn = typeof item.nameEn === 'string' ? item.nameEn.trim().slice(0, 140) : '';
            const nameAr = typeof item.nameAr === 'string' ? item.nameAr.trim().slice(0, 140) : '';
            const price = typeof item.price === 'string' ? item.price.trim().slice(0, 60) : '';
            const rawImg = typeof item.image === 'string' ? item.image.trim() : '';
            const validImg =
              rawImg.startsWith('https://') ||
              rawImg.startsWith('http://') ||
              rawImg.startsWith('data:image/')
                ? rawImg
                : undefined;
            return {
              name,
              ...(nameEn ? { nameEn } : {}),
              ...(nameAr ? { nameAr } : {}),
              price,
              ...(validImg ? { image: validImg } : {}),
            };
          })
          .filter((item) => item.name.length > 0)
      : [];

    const cleanPhotos = Array.isArray(incomingPhotos)
      ? incomingPhotos
          .filter((p): p is string => typeof p === 'string')
          .map((p) => p.trim())
          .filter(
            (p) =>
              p.startsWith('https://') ||
              p.startsWith('http://') ||
              p.startsWith('data:image/')
          )
          .slice(0, 12)
      : [];

    const cleanOfferings = (offerings ?? '').trim();
    const hasCompleteProduct = cleanProducts.some((p) => p.name.length > 0 && p.price.length > 0);

    if (!cleanBiz || !cleanTown || !cleanOfferings || !cleanContact || !hasCompleteProduct) {
      res.status(400).json({
        error:
          language === 'ar'
            ? 'يرجى تعبئة اسم المشروع والمدينة والوصف وقناة تواصل واحدة على الأقل ومنتج واحد بالاسم والسعر.'
            : 'Please fill in your business name, town/oasis, business offerings, at least one contact channel, and at least one product with name and price.',
      });
      return;
    }

    if (privacyConsent !== true) {
      res.status(400).json({
        error:
          language === 'ar'
            ? 'يرجى قراءة سياسة الخصوصية والموافقة عليها قبل النشر.'
            : 'Please read and agree to Ramsa’s Privacy Policy before publishing.',
      });
      return;
    }

    const cleanSubmissionId =
      typeof incomingSubmissionId === 'string' &&
      /^RAMSA-[A-Z0-9]{4,}$/i.test(incomingSubmissionId.trim())
        ? incomingSubmissionId.trim().toUpperCase()
        : generateBusinessSubmissionId();

    const cleanSellerPasscode = normalizeSellerPasscode(incomingSellerPasscode);

    const nowIso = new Date().toISOString();
    const state = readStore();
    const newBusiness: FamilyBusiness = {
      id: `biz-${Date.now()}`,
      submissionId: cleanSubmissionId,
      businessName: cleanBiz,
      arabicName: (arabicName ?? '').trim() || undefined,
      businessNameEn: (businessNameEn ?? '').trim() || undefined,
      familyOwner: cleanOwner,
      familyOwnerAr: (familyOwnerAr ?? '').trim() || undefined,
      familyOwnerEn: (familyOwnerEn ?? '').trim() || undefined,
      town: cleanTown,
      category: cleanCategory,
      offerings: cleanOfferings,
      offeringsAr: (offeringsAr ?? '').trim() || undefined,
      offeringsEn: (offeringsEn ?? '').trim() || undefined,
      products: cleanProducts.length > 0 ? cleanProducts : undefined,
      photos: cleanPhotos.length > 0 ? cleanPhotos : undefined,
      contact: cleanContact,
      ...(cleanChannels ? { contactChannels: cleanChannels } : {}),
      ...(isValidSellerPasscode(cleanSellerPasscode) ? { sellerPasscode: cleanSellerPasscode } : {}),
      verificationStatus: 'pending',
      verified: false,
      createdAt: nowIso,
      privacyConsent: true,
      privacyPolicyVersion:
        typeof privacyPolicyVersion === 'string' && privacyPolicyVersion.trim()
          ? privacyPolicyVersion.trim()
          : '1.0',
      consentTimestamp:
        typeof consentTimestamp === 'string' && consentTimestamp.trim()
          ? consentTimestamp.trim()
          : nowIso,
      language: language === 'ar' ? 'ar' : 'en',
    };

    const newKey = `${cleanBiz.toLowerCase()}|${cleanContact.toLowerCase()}`;
    if (Array.isArray(state.dismissedBusinessKeys)) {
      state.dismissedBusinessKeys = state.dismissedBusinessKeys.filter((k) => k !== newKey);
    }
    state.familyBusinesses = [newBusiness, ...state.familyBusinesses].slice(0, 40);
    writeStore(state);

    res.status(201).json({
      business: sanitizeBusinessForClient(newBusiness),
      submissionId: newBusiness.submissionId,
      dashboard: sanitizeDashboardForClient(state),
    });
  });

  app.post('/api/businesses/:id/approve', (req, res) => {
    const { id } = req.params;
    const state = readStore();
    const nowIso = new Date().toISOString();
    let found = false;

    state.familyBusinesses = state.familyBusinesses.map((biz) => {
      if (biz.id === id) {
        found = true;
        return {
          ...biz,
          verificationStatus: 'verified',
          verified: true,
          hasPendingUpdate: false,
          pendingUpdate: undefined,
          previousApprovedData: undefined,
          declineNote: undefined,
          moderatedAt: nowIso,
        };
      }
      return biz;
    });

    if (!found) {
      res.status(404).json({ error: 'Family business submission not found.' });
      return;
    }

    writeStore(state);
    res.json({ dashboard: sanitizeDashboardForClient(state) });
  });

  app.post('/api/businesses/:id/verification', (req, res) => {
    const { id } = req.params;
    const nextStatus = normalizeVerificationStatus(
      req.body?.verificationStatus,
      undefined,
      'verified'
    );
    const fallbackSubId = normalizeSellerSubmissionId(req.body?.submissionId);
    const declineNote =
      typeof req.body?.declineNote === 'string'
        ? req.body.declineNote.trim().slice(0, 280)
        : '';
    const state = readStore();
    const nowIso = new Date().toISOString();
    let found = false;

    state.familyBusinesses = state.familyBusinesses.map((biz) => {
      const matchesId = biz.id === id;
      const matchesSubId =
        Boolean(fallbackSubId) &&
        normalizeSellerSubmissionId(biz.submissionId) === fallbackSubId;
      if (!matchesId && !matchesSubId) return biz;
      found = true;

      if (nextStatus === 'declined' && biz.previousApprovedData) {
        const prev = biz.previousApprovedData;
        return {
          ...biz,
          businessName: prev.businessName,
          arabicName: prev.arabicName,
          businessNameEn: prev.businessNameEn,
          familyOwner: prev.familyOwner,
          familyOwnerAr: prev.familyOwnerAr,
          familyOwnerEn: prev.familyOwnerEn,
          town: prev.town,
          category: prev.category,
          offerings: prev.offerings,
          offeringsAr: prev.offeringsAr,
          offeringsEn: prev.offeringsEn,
          products: prev.products,
          photos: prev.photos ?? biz.photos,
          contact: prev.contact,
          contactChannels: prev.contactChannels,
          language: prev.language || biz.language,
          verificationStatus: 'verified',
          verified: true,
          hasPendingUpdate: false,
          pendingUpdate: undefined,
          previousApprovedData: undefined,
          declineNote: declineNote || undefined,
          moderatedAt: nowIso,
          updatedAt: nowIso,
        };
      }

      return {
        ...biz,
        verificationStatus: nextStatus,
        verified: nextStatus === 'verified',
        hasPendingUpdate: false,
        pendingUpdate: undefined,
        previousApprovedData: undefined,
        declineNote: nextStatus === 'verified' ? undefined : declineNote || undefined,
        moderatedAt: nowIso,
        updatedAt: nowIso,
      };
    });

    if (!found) {
      res.status(404).json({ error: 'Family business submission not found.' });
      return;
    }

    writeStore(state);
    res.json({ dashboard: sanitizeDashboardForClient(state) });
  });

  app.post('/api/businesses/update', (req, res) => {
    const {
      submissionId,
      businessName,
      arabicName,
      businessNameEn,
      familyOwner,
      familyOwnerAr,
      familyOwnerEn,
      town,
      category,
      offerings,
      offeringsAr,
      offeringsEn,
      products: incomingProducts,
      photos: incomingPhotos,
      contact,
      contactChannels: incomingContactChannels,
      language,
    } = req.body as {
      submissionId?: string;
      businessName?: string;
      arabicName?: string;
      businessNameEn?: string;
      familyOwner?: string;
      familyOwnerAr?: string;
      familyOwnerEn?: string;
      town?: string;
      category?: BusinessCategory;
      offerings?: string;
      offeringsAr?: string;
      offeringsEn?: string;
      products?: Array<{ name?: string; nameEn?: string; nameAr?: string; price?: string; image?: string }>;
      photos?: string[];
      contact?: string;
      contactChannels?: BusinessContactChannels;
      language?: 'en' | 'ar';
    };

    const cleanSubId = (submissionId ?? '').trim().toUpperCase();
    const cleanBiz = (businessName ?? '').trim();
    const cleanOwner = (familyOwner ?? '').trim();
    const cleanTown = (town ?? '').trim();
    const cleanChannels = sanitizeContactChannels(incomingContactChannels);
    const cleanContact =
      (contact ?? '').trim() || (cleanChannels ? buildCombinedContactString(cleanChannels) : '');
    const cleanCategory = VALID_BUSINESS_CATEGORIES.includes(category as BusinessCategory)
      ? (category as BusinessCategory)
      : 'Al-Sadu & Textiles';

    const cleanProducts = Array.isArray(incomingProducts)
      ? incomingProducts
          .filter((item) => item && typeof item === 'object')
          .map((item) => {
            const name = typeof item.name === 'string' ? item.name.trim().slice(0, 140) : '';
            const nameEn = typeof item.nameEn === 'string' ? item.nameEn.trim().slice(0, 140) : '';
            const nameAr = typeof item.nameAr === 'string' ? item.nameAr.trim().slice(0, 140) : '';
            const price = typeof item.price === 'string' ? item.price.trim().slice(0, 60) : '';
            const rawImg = typeof item.image === 'string' ? item.image.trim() : '';
            const validImg =
              rawImg.startsWith('https://') ||
              rawImg.startsWith('http://') ||
              rawImg.startsWith('data:image/')
                ? rawImg
                : undefined;
            return {
              name,
              ...(nameEn ? { nameEn } : {}),
              ...(nameAr ? { nameAr } : {}),
              price,
              ...(validImg ? { image: validImg } : {}),
            };
          })
          .filter((item) => item.name.length > 0)
      : [];

    const cleanPhotos = Array.isArray(incomingPhotos)
      ? incomingPhotos
          .filter((url): url is string => typeof url === 'string')
          .map((url) => url.trim())
          .filter(
            (url) =>
              url.startsWith('https://') ||
              url.startsWith('http://') ||
              url.startsWith('data:image/')
          )
      : undefined;

    const cleanOfferings = (offerings ?? '').trim();
    const hasCompleteProduct = cleanProducts.some((p) => p.name.length > 0 && p.price.length > 0);

    if (!cleanSubId || !cleanBiz || !cleanTown || !cleanOfferings || !cleanContact || !hasCompleteProduct) {
      res.status(400).json({
        error: 'Please fill in all required listing fields before submitting your update.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const state = readStore();
    let matched = false;
    let movedFromApproved = false;

    state.familyBusinesses = state.familyBusinesses.map((biz) => {
      if ((biz.submissionId || '').trim().toUpperCase() !== cleanSubId) {
        return biz;
      }
      matched = true;
      const currentBucket = normalizeCheckStatusBucket(biz.verificationStatus, biz.verified);
      const previousApprovedData: PreviousApprovedBusinessData | undefined =
        currentBucket === 'verified'
          ? {
              businessName: biz.businessName,
              arabicName: biz.arabicName,
              businessNameEn: biz.businessNameEn,
              familyOwner: biz.familyOwner,
              familyOwnerAr: biz.familyOwnerAr,
              familyOwnerEn: biz.familyOwnerEn,
              town: biz.town,
              category: biz.category,
              offerings: biz.offerings,
              offeringsAr: biz.offeringsAr,
              offeringsEn: biz.offeringsEn,
              products: biz.products,
              photos: biz.photos,
              contact: biz.contact,
              contactChannels: biz.contactChannels,
              language: biz.language,
              moderatedAt: biz.moderatedAt,
            }
          : currentBucket === 'pending' && biz.previousApprovedData
            ? biz.previousApprovedData
            : undefined;

      if (previousApprovedData) {
        movedFromApproved = true;
      }

      return {
        ...biz,
        businessName: cleanBiz,
        arabicName: (arabicName ?? '').trim() || undefined,
        businessNameEn: (businessNameEn ?? '').trim() || undefined,
        familyOwner: cleanOwner,
        familyOwnerAr: (familyOwnerAr ?? '').trim() || undefined,
        familyOwnerEn: (familyOwnerEn ?? '').trim() || undefined,
        town: cleanTown,
        category: cleanCategory,
        offerings: cleanOfferings,
        offeringsAr: (offeringsAr ?? '').trim() || undefined,
        offeringsEn: (offeringsEn ?? '').trim() || undefined,
        products: cleanProducts.length > 0 ? cleanProducts : undefined,
        ...(cleanPhotos && cleanPhotos.length > 0 ? { photos: cleanPhotos } : {}),
        contact: cleanContact,
        contactChannels: cleanChannels,
        language: language === 'ar' ? 'ar' : 'en',
        verificationStatus: 'pending',
        verified: false,
        hasPendingUpdate: false,
        pendingUpdate: undefined,
        previousApprovedData,
        moderatedAt: undefined,
        updatedAt: nowIso,
        declineNote: undefined,
      };
    });

    if (!matched) {
      const upsertedBusiness: FamilyBusiness = {
        id: `biz-${Date.now()}`,
        submissionId: cleanSubId,
        businessName: cleanBiz,
        arabicName: (arabicName ?? '').trim() || undefined,
        businessNameEn: (businessNameEn ?? '').trim() || undefined,
        familyOwner: cleanOwner,
        familyOwnerAr: (familyOwnerAr ?? '').trim() || undefined,
        familyOwnerEn: (familyOwnerEn ?? '').trim() || undefined,
        town: cleanTown,
        category: cleanCategory,
        offerings: cleanOfferings,
        offeringsAr: (offeringsAr ?? '').trim() || undefined,
        offeringsEn: (offeringsEn ?? '').trim() || undefined,
        products: cleanProducts.length > 0 ? cleanProducts : undefined,
        photos: cleanPhotos && cleanPhotos.length > 0 ? cleanPhotos : undefined,
        contact: cleanContact,
        ...(cleanChannels ? { contactChannels: cleanChannels } : {}),
        language: language === 'ar' ? 'ar' : 'en',
        verificationStatus: 'pending',
        verified: false,
        hasPendingUpdate: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      state.familyBusinesses = [upsertedBusiness, ...state.familyBusinesses].slice(0, 60);
    }

    writeStore(state);

    res.json({
      ok: true,
      matched: true,
      hasPendingUpdate: false,
      movedFromApproved,
      submissionId: cleanSubId,
      businessName: cleanBiz,
      dashboard: sanitizeDashboardForClient(state),
    });
  });

  app.post('/api/businesses/:id/moderator-edit', (req, res) => {
    const { id } = req.params;
    const {
      submissionId,
      oldBusinessName,
      oldContact,
      businessName,
      arabicName,
      businessNameEn,
      familyOwner,
      familyOwnerAr,
      familyOwnerEn,
      town,
      category,
      offerings,
      offeringsAr,
      offeringsEn,
      products: incomingProducts,
      photos: incomingPhotos,
      contact,
      contactChannels: incomingContactChannels,
      language,
      verificationStatus: fallbackStatusRaw,
    } = req.body as {
      submissionId?: string;
      oldBusinessName?: string;
      oldContact?: string;
      businessName?: string;
      arabicName?: string;
      businessNameEn?: string;
      familyOwner?: string;
      familyOwnerAr?: string;
      familyOwnerEn?: string;
      town?: string;
      category?: BusinessCategory;
      offerings?: string;
      offeringsAr?: string;
      offeringsEn?: string;
      products?: Array<{ name?: string; nameEn?: string; nameAr?: string; price?: string; image?: string }>;
      photos?: string[];
      contact?: string;
      contactChannels?: BusinessContactChannels;
      language?: 'en' | 'ar';
      verificationStatus?: BusinessVerificationStatus;
    };

    const cleanSubId = normalizeSellerSubmissionId(submissionId);
    const cleanOldKey =
      oldBusinessName && oldContact
        ? `${oldBusinessName.trim().toLowerCase()}|${oldContact.trim().toLowerCase()}`
        : '';
    const cleanBiz = (businessName ?? '').trim();
    const cleanOwner = (familyOwner ?? '').trim();
    const cleanTown = (town ?? '').trim();
    const cleanChannels = sanitizeContactChannels(incomingContactChannels);
    const cleanContact =
      (contact ?? '').trim() || (cleanChannels ? buildCombinedContactString(cleanChannels) : '');
    const cleanCategory = VALID_BUSINESS_CATEGORIES.includes(category as BusinessCategory)
      ? (category as BusinessCategory)
      : 'Al-Sadu & Textiles';

    const cleanProducts = Array.isArray(incomingProducts)
      ? incomingProducts
          .filter((item) => item && typeof item === 'object')
          .map((item) => {
            const name = typeof item.name === 'string' ? item.name.trim().slice(0, 140) : '';
            const nameEn = typeof item.nameEn === 'string' ? item.nameEn.trim().slice(0, 140) : '';
            const nameAr = typeof item.nameAr === 'string' ? item.nameAr.trim().slice(0, 140) : '';
            const price = typeof item.price === 'string' ? item.price.trim().slice(0, 60) : '';
            const rawImg = typeof item.image === 'string' ? item.image.trim() : '';
            const validImg =
              rawImg.startsWith('https://') ||
              rawImg.startsWith('http://') ||
              rawImg.startsWith('data:image/')
                ? rawImg
                : undefined;
            return {
              name,
              ...(nameEn ? { nameEn } : {}),
              ...(nameAr ? { nameAr } : {}),
              price,
              ...(validImg ? { image: validImg } : {}),
            };
          })
          .filter((item) => item.name.length > 0)
      : [];

    const hasExplicitPhotos = Array.isArray(incomingPhotos);
    const cleanPhotos = hasExplicitPhotos
      ? incomingPhotos
          .filter((url): url is string => typeof url === 'string')
          .map((url) => url.trim())
          .filter(
            (url) =>
              url.startsWith('https://') ||
              url.startsWith('http://') ||
              url.startsWith('data:image/')
          )
      : undefined;

    const cleanOfferings = (offerings ?? '').trim();
    const hasCompleteProduct = cleanProducts.some((p) => p.name.length > 0 && p.price.length > 0);

    if (!cleanBiz || !cleanTown || !cleanOfferings || !cleanContact || !hasCompleteProduct) {
      res.status(400).json({
        error: 'Please fill in all required listing fields before saving changes.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const state = readStore();
    let updatedRecord: FamilyBusiness | null = null;

    state.familyBusinesses = state.familyBusinesses.map((biz) => {
      const matchesId = biz.id === id;
      const matchesSubId =
        Boolean(cleanSubId) && normalizeSellerSubmissionId(biz.submissionId) === cleanSubId;
      const bizKey = `${biz.businessName.trim().toLowerCase()}|${biz.contact.trim().toLowerCase()}`;
      const matchesOldKey = Boolean(cleanOldKey) && bizKey === cleanOldKey;
      if (!matchesId && !matchesSubId && !matchesOldKey) {
        return biz;
      }

      const preservedBucket = normalizeCheckStatusBucket(biz.verificationStatus, biz.verified);
      const isVerified = preservedBucket === 'verified';
      const nextPhotos =
        cleanPhotos !== undefined
          ? cleanPhotos.length > 0
            ? cleanPhotos
            : undefined
          : biz.photos;

      updatedRecord = {
        ...biz,
        ...(cleanSubId && !biz.submissionId ? { submissionId: cleanSubId } : {}),
        businessName: cleanBiz,
        arabicName: (arabicName ?? '').trim() || undefined,
        businessNameEn: (businessNameEn ?? '').trim() || undefined,
        familyOwner: cleanOwner,
        familyOwnerAr: (familyOwnerAr ?? '').trim() || undefined,
        familyOwnerEn: (familyOwnerEn ?? '').trim() || undefined,
        town: cleanTown,
        category: cleanCategory,
        offerings: cleanOfferings,
        offeringsAr: (offeringsAr ?? '').trim() || undefined,
        offeringsEn: (offeringsEn ?? '').trim() || undefined,
        products: cleanProducts.length > 0 ? cleanProducts : undefined,
        photos: nextPhotos,
        contact: cleanContact,
        contactChannels: cleanChannels,
        language: language === 'ar' ? 'ar' : 'en',
        verificationStatus: preservedBucket,
        verified: isVerified,
        hasPendingUpdate: false,
        pendingUpdate: undefined,
        previousApprovedData: undefined,
        ...(isVerified ? { declineNote: undefined } : {}),
        moderatedAt: nowIso,
        updatedAt: nowIso,
      };
      return updatedRecord;
    });

    if (!updatedRecord) {
      const fallbackBucket = normalizeCheckStatusBucket(fallbackStatusRaw, fallbackStatusRaw === 'verified');
      const createdRecord: FamilyBusiness = {
        id: id && id.startsWith('biz-') ? id : `biz-${Date.now()}`,
        ...(cleanSubId ? { submissionId: cleanSubId } : {}),
        businessName: cleanBiz,
        arabicName: (arabicName ?? '').trim() || undefined,
        businessNameEn: (businessNameEn ?? '').trim() || undefined,
        familyOwner: cleanOwner,
        familyOwnerAr: (familyOwnerAr ?? '').trim() || undefined,
        familyOwnerEn: (familyOwnerEn ?? '').trim() || undefined,
        town: cleanTown,
        category: cleanCategory,
        offerings: cleanOfferings,
        offeringsAr: (offeringsAr ?? '').trim() || undefined,
        offeringsEn: (offeringsEn ?? '').trim() || undefined,
        products: cleanProducts.length > 0 ? cleanProducts : undefined,
        photos: cleanPhotos && cleanPhotos.length > 0 ? cleanPhotos : undefined,
        contact: cleanContact,
        ...(cleanChannels ? { contactChannels: cleanChannels } : {}),
        language: language === 'ar' ? 'ar' : 'en',
        verificationStatus: fallbackBucket,
        verified: fallbackBucket === 'verified',
        hasPendingUpdate: false,
        createdAt: nowIso,
        moderatedAt: nowIso,
        updatedAt: nowIso,
      };
      updatedRecord = createdRecord;
      state.familyBusinesses = [createdRecord, ...state.familyBusinesses].slice(0, 60);
    }

    writeStore(state);
    res.json({
      ok: true,
      business: sanitizeBusinessForClient(updatedRecord),
      dashboard: sanitizeDashboardForClient(state),
    });
  });

  app.post('/api/businesses/:id/resolve-update', (req, res) => {
    const { id } = req.params;
    const rawAction = req.body?.action ?? req.body?.decision;
    const action = rawAction === 'decline' ? 'decline' : 'approve';
    const fallbackSubId = normalizeSellerSubmissionId(req.body?.submissionId);
    const declineNote =
      typeof req.body?.declineNote === 'string'
        ? req.body.declineNote.trim().slice(0, 280)
        : '';
    const state = readStore();
    const nowIso = new Date().toISOString();
    let found = false;

    state.familyBusinesses = state.familyBusinesses.map((biz) => {
      const matchesId = biz.id === id;
      const matchesSubId =
        Boolean(fallbackSubId) &&
        normalizeSellerSubmissionId(biz.submissionId) === fallbackSubId;
      if (!matchesId && !matchesSubId) return biz;
      found = true;
      if (action === 'approve' && biz.pendingUpdate) {
        const upd = biz.pendingUpdate;
        return {
          ...biz,
          businessName: upd.businessName,
          arabicName: upd.arabicName || undefined,
          familyOwner: upd.familyOwner,
          town: upd.town,
          category: upd.category,
          offerings: upd.offerings,
          products: Array.isArray(upd.products) ? upd.products : biz.products,
          photos: Array.isArray(upd.photos) ? upd.photos : biz.photos,
          contact: upd.contact,
          contactChannels: upd.contactChannels ?? biz.contactChannels,
          language: upd.language || biz.language,
          businessNameEn: undefined,
          familyOwnerAr: undefined,
          familyOwnerEn: undefined,
          offeringsAr: undefined,
          offeringsEn: undefined,
          verificationStatus: 'verified',
          verified: true,
          hasPendingUpdate: false,
          pendingUpdate: undefined,
          declineNote: undefined,
          moderatedAt: nowIso,
          updatedAt: nowIso,
        };
      }
      if (action === 'approve') {
        return {
          ...biz,
          verificationStatus: 'verified',
          verified: true,
          hasPendingUpdate: false,
          pendingUpdate: undefined,
          declineNote: undefined,
          moderatedAt: nowIso,
          updatedAt: nowIso,
        };
      }
      return {
        ...biz,
        verificationStatus: 'verified',
        verified: true,
        hasPendingUpdate: false,
        pendingUpdate: undefined,
        declineNote: declineNote || undefined,
        moderatedAt: nowIso,
        updatedAt: nowIso,
      };
    });

    if (!found) {
      res.status(404).json({ error: 'Family business not found.' });
      return;
    }

    writeStore(state);
    res.json({ dashboard: sanitizeDashboardForClient(state) });
  });

  app.post('/api/businesses/remove', (req, res) => {
    const { id, submissionId, businessKey } = req.body as {
      id?: string;
      submissionId?: string;
      businessKey?: string;
    };
    const cleanId = typeof id === 'string' ? id.trim() : '';
    const cleanSubId = typeof submissionId === 'string' ? submissionId.trim().toUpperCase() : '';
    const cleanKey = typeof businessKey === 'string' ? businessKey.trim().toLowerCase() : '';

    const state = readStore();
    state.familyBusinesses = state.familyBusinesses.filter((biz) => {
      if (cleanId && biz.id === cleanId) return false;
      if (cleanSubId && biz.submissionId?.trim().toUpperCase() === cleanSubId) return false;
      const bizKey = `${biz.businessName.trim().toLowerCase()}|${biz.contact.trim().toLowerCase()}`;
      if (cleanKey && bizKey === cleanKey) return false;
      return true;
    });

    if (cleanKey) {
      const existingDismissed = Array.isArray(state.dismissedBusinessKeys)
        ? state.dismissedBusinessKeys
        : [];
      state.dismissedBusinessKeys = Array.from(new Set([cleanKey, ...existingDismissed])).slice(0, 200);
    }

    writeStore(state);
    res.json({ ok: true, dashboard: sanitizeDashboardForClient(state) });
  });

  app.delete('/api/businesses/:id', (req, res) => {
    const { id } = req.params;
    const state = readStore();
    state.familyBusinesses = state.familyBusinesses.filter((biz) => biz.id !== id);
    writeStore(state);
    res.json({ ok: true, dashboard: sanitizeDashboardForClient(state) });
  });

  app.post('/api/signups/:id/moderate', (req, res) => {
    const { id } = req.params;
    const rawStatus = typeof req.body?.moderationStatus === 'string' ? req.body.moderationStatus.trim().toLowerCase() : '';
    if (rawStatus !== 'approved' && rawStatus !== 'rejected' && rawStatus !== 'pending') {
      res.status(400).json({ error: 'Invalid moderation status.' });
      return;
    }
    const state = readStore();
    let found = false;

    state.recentSignups = state.recentSignups.map((signup) => {
      if (signup.id === id) {
        found = true;
        return {
          ...signup,
          moderationStatus: rawStatus as 'pending' | 'approved' | 'rejected',
        };
      }
      return signup;
    });

    if (!found) {
      res.status(404).json({ error: 'Visitor message not found.' });
      return;
    }

    writeStore(state);
    res.json({ dashboard: state });
  });

  // Serve local craft narration MP3s with graceful fallback to /audio/default.mp3
  // so missing audio files never fall through to the SPA HTML page.
  const publicAudioDir = path.resolve(process.cwd(), 'public', 'audio');
  const distAudioDir = path.resolve(process.cwd(), 'dist', 'audio');

  const resolveAudioFilePath = (safeName: string): string | null => {
    const candidates: string[] = [];
    const dirs =
      process.env.NODE_ENV !== 'production'
        ? [publicAudioDir]
        : [publicAudioDir, distAudioDir];

    for (const dir of dirs) {
      if (!fs.existsSync(dir)) continue;
      const exactPath = path.join(dir, safeName);
      if (fs.existsSync(exactPath)) {
        candidates.push(exactPath);
        continue;
      }
      const targetLower = safeName.toLowerCase();
      const match = fs.readdirSync(dir).find((f) => f.toLowerCase() === targetLower);
      if (match) {
        candidates.push(path.join(dir, match));
      }
    }

    if (candidates.length === 0) return null;
    if (candidates.length === 1) return candidates[0];

    // Prefer the most recently modified copy if both public/audio and dist/audio exist
    return candidates.sort(
      (a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs
    )[0];
  };

  app.get('/api/audio-versions', (_req, res) => {
    const versions: Record<string, string> = {};
    const dirs =
      process.env.NODE_ENV !== 'production'
        ? [publicAudioDir]
        : [publicAudioDir, distAudioDir];

    const fileNames = new Set<string>();
    for (const dir of dirs) {
      if (!fs.existsSync(dir)) continue;
      for (const file of fs.readdirSync(dir)) {
        if (file.toLowerCase().endsWith('.mp3')) {
          fileNames.add(file);
        }
      }
    }

    for (const file of fileNames) {
      const resolved = resolveAudioFilePath(file);
      if (!resolved) continue;
      try {
        const stat = fs.statSync(resolved);
        versions[file.toLowerCase()] = `${stat.size}-${Math.round(stat.mtimeMs)}`;
      } catch {
        // Skip unreadable entry
      }
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({ versions });
  });

  app.post('/api/youth-moderator/verify', (req, res) => {
    const submitted =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const configuredPasscode =
      (process.env.RAMSA_MODERATOR_PASSCODE || 'RAMSA-2026').trim();

    if (!submitted || !configuredPasscode) {
      res.status(401).json({ ok: false, error: 'Invalid moderator passcode.' });
      return;
    }

    const a = Buffer.from(submitted, 'utf8');
    const b = Buffer.from(configuredPasscode, 'utf8');
    const isMatch = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!isMatch) {
      res.status(401).json({ ok: false, error: 'Incorrect moderator passcode.' });
      return;
    }

    res.json({ ok: true });
  });

  // Explicit JSON fallback for unknown /api/* routes so API clients never receive HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Explicit JSON error middleware (handles PayloadTooLargeError, malformed JSON, etc.)
  app.use((err: { status?: number; type?: string; message?: string }, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      const status = err.status || (err.type === 'entity.too.large' ? 413 : 500);
      const message =
        err.type === 'entity.too.large'
          ? 'The selected image is too large. Please try a smaller photo.'
          : err.message || 'Server error while processing your request.';
      res.status(status).json({ error: message });
      return;
    }
    next(err);
  });

  app.get('/audio/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename || '');
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    res.setHeader('Accept-Ranges', 'bytes');

    if (safeName.toLowerCase().endsWith('.mp3')) {
      const resolved = resolveAudioFilePath(safeName);
      if (resolved) {
        res.type('audio/mpeg');
        res.sendFile(resolved);
        return;
      }
    }
    const fallback = resolveAudioFilePath('default.mp3');
    if (fallback) {
      res.type('audio/mpeg');
      res.sendFile(fallback);
      return;
    }
    res.status(404).end();
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ramsa (رمسة) server listening on http://localhost:${PORT}`);
  });
}

startServer();
