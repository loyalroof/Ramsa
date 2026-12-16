import {
  deleteObject,
  getDownloadURL,
  getStorage,
  listAll,
  ref,
  uploadBytes,
} from 'firebase/storage';
import type { BusinessProduct } from '../types';
import { getFirebaseAppClient } from './firestoreDashboard';

export interface CompressedBusinessPhoto {
  id: string;
  fileName: string;
  blob: Blob;
  dataUrl: string;
  mimeType: string;
  ext: string;
  width: number;
  height: number;
}

export interface ProductRowDraft {
  name: string;
  nameEn?: string;
  nameAr?: string;
  price: string;
  image?: string;
  pendingPhoto?: CompressedBusinessPhoto;
}

const MAX_DEFAULT_WIDTH = 700;
const DEFAULT_QUALITY = 0.72;
// Leave generous headroom inside Firestore's 1 MiB (1,048,576 bytes) doc limit
const FIRESTORE_FALLBACK_PHOTO_BUDGET_BYTES = 680 * 1024;
const STORAGE_UPLOAD_TIMEOUT_MS = 8500;

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image data'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode image'));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

async function encodeCanvasWithFallback(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<{ blob: Blob; dataUrl: string; mimeType: string; ext: string }> {
  const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
  if (webpBlob && webpBlob.type === 'image/webp' && webpBlob.size > 0) {
    const dataUrl = await readFileAsDataUrl(webpBlob);
    if (dataUrl.startsWith('data:image/webp')) {
      return { blob: webpBlob, dataUrl, mimeType: 'image/webp', ext: 'webp' };
    }
  }

  const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
  if (jpegBlob && jpegBlob.size > 0) {
    const dataUrl = await readFileAsDataUrl(jpegBlob);
    return { blob: jpegBlob, dataUrl, mimeType: 'image/jpeg', ext: 'jpg' };
  }

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const res = await fetch(dataUrl);
  const fallbackBlob = await res.blob();
  return { blob: fallbackBlob, dataUrl, mimeType: 'image/jpeg', ext: 'jpg' };
}

export async function compressImageForSouq(
  file: File,
  maxWidth = MAX_DEFAULT_WIDTH,
  quality = DEFAULT_QUALITY
): Promise<CompressedBusinessPhoto> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const naturalW = Math.max(1, img.naturalWidth || img.width || maxWidth);
    const naturalH = Math.max(1, img.naturalHeight || img.height || maxWidth);
    const scale = naturalW > maxWidth ? maxWidth / naturalW : 1;
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const encoded = await encodeCanvasWithFallback(canvas, quality);
    return {
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      fileName: file.name,
      blob: encoded.blob,
      dataUrl: encoded.dataUrl,
      mimeType: encoded.mimeType,
      ext: encoded.ext,
      width: targetW,
      height: targetH,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function recompressDataUrlToBudget(
  dataUrl: string,
  targetMaxBytesPerPhoto: number
): Promise<string> {
  if (dataUrl.length <= targetMaxBytesPerPhoto) return dataUrl;

  try {
    const img = await loadImageElement(dataUrl);
    const naturalW = Math.max(1, img.naturalWidth || img.width || 600);
    const naturalH = Math.max(1, img.naturalHeight || img.height || 450);

    const steps: Array<{ maxW: number; q: number }> = [
      { maxW: 560, q: 0.62 },
      { maxW: 440, q: 0.54 },
      { maxW: 340, q: 0.46 },
      { maxW: 260, q: 0.4 },
    ];

    let best = dataUrl;
    for (const step of steps) {
      const scale = naturalW > step.maxW ? step.maxW / naturalW : 1;
      const w = Math.max(1, Math.round(naturalW * scale));
      const h = Math.max(1, Math.round(naturalH * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const encoded = await encodeCanvasWithFallback(canvas, step.q);
      best = encoded.dataUrl;
      if (best.length <= targetMaxBytesPerPhoto) {
        return best;
      }
    }
    return best;
  } catch {
    return dataUrl;
  }
}

async function uploadSinglePhotoToFirebaseStorage(
  photo: CompressedBusinessPhoto,
  submissionId: string,
  index: number
): Promise<string | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }
  const app = await getFirebaseAppClient();
  if (!app) return null;

  try {
    const storage = getStorage(app);
    const safeSubId = submissionId.replace(/[^a-zA-Z0-9_-]/g, '') || 'maker';
    const objectPath = `ramsa_makers/${safeSubId}/product-${index}-${Date.now()}.${photo.ext}`;
    const storageRef = ref(storage, objectPath);

    const uploadTask = (async () => {
      await uploadBytes(storageRef, photo.blob, {
        contentType: photo.mimeType,
        cacheControl: 'public,max-age=31536000',
      });
      return getDownloadURL(storageRef);
    })();

    const timeoutPromise = new Promise<null>((resolve) => {
      window.setTimeout(() => resolve(null), STORAGE_UPLOAD_TIMEOUT_MS);
    });

    const url = await Promise.race([uploadTask, timeoutPromise]);
    return typeof url === 'string' && url.startsWith('http') ? url : null;
  } catch {
    return null;
  }
}

export async function deleteBusinessStorageImages(
  submissionId?: string,
  imageUrls: string[] = []
): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  const app = await getFirebaseAppClient();
  if (!app) return;

  try {
    const storage = getStorage(app);
    const deletePromises: Promise<void>[] = [];
    const seenUrls = new Set<string>();

    for (const rawUrl of imageUrls) {
      if (typeof rawUrl !== 'string') continue;
      const url = rawUrl.trim();
      if (!url || seenUrls.has(url)) continue;
      if (
        !url.startsWith('https://firebasestorage.googleapis.com/') &&
        !url.startsWith('https://storage.googleapis.com/') &&
        !url.startsWith('gs://')
      ) {
        continue;
      }
      seenUrls.add(url);
      try {
        const objectRef = ref(storage, url);
        deletePromises.push(deleteObject(objectRef).catch(() => {}));
      } catch {
        // Ignore invalid/external URLs
      }
    }

    const safeSubId = typeof submissionId === 'string'
      ? submissionId.replace(/[^a-zA-Z0-9_-]/g, '')
      : '';
    if (safeSubId) {
      try {
        const folderRef = ref(storage, `ramsa_makers/${safeSubId}`);
        const listRes = await listAll(folderRef).catch(() => null);
        if (listRes) {
          for (const itemRef of listRes.items) {
            deletePromises.push(deleteObject(itemRef).catch(() => {}));
          }
        }
      } catch {
        // Ignore if folder listing is unavailable
      }
    }

    if (deletePromises.length > 0) {
      await Promise.all(deletePromises);
    }
  } catch {
    // Non-blocking storage cleanup
  }
}

/**
 * Resolves all per-product photos for a list of ProductRowDraft items.
 * Newly attached photos are uploaded to Firebase Storage, falling back gracefully
 * to compact compressed data URLs within Firestore's 1 MiB document ceiling.
 */
export async function resolveProductDraftsWithImages(
  drafts: ProductRowDraft[],
  submissionId: string
): Promise<BusinessProduct[]> {
  const validDrafts = drafts
    .map((d) => ({
      name: d.name.trim().slice(0, 140),
      nameEn: typeof d.nameEn === 'string' && d.nameEn.trim() ? d.nameEn.trim().slice(0, 140) : undefined,
      nameAr: typeof d.nameAr === 'string' && d.nameAr.trim() ? d.nameAr.trim().slice(0, 140) : undefined,
      price: d.price.trim().slice(0, 60),
      image: typeof d.image === 'string' ? d.image.trim() : undefined,
      pendingPhoto: d.pendingPhoto,
    }))
    .filter((d) => d.name.length > 0);

  if (validDrafts.length === 0) return [];

  const resolvedImages = await Promise.all(
    validDrafts.map(async (draft, idx) => {
      if (draft.pendingPhoto) {
        const remoteUrl = await uploadSinglePhotoToFirebaseStorage(
          draft.pendingPhoto,
          submissionId,
          idx
        );
        if (remoteUrl) {
          return { isDataUrl: false, url: remoteUrl };
        }
        return { isDataUrl: true, url: draft.pendingPhoto.dataUrl };
      }
      if (
        draft.image &&
        (draft.image.startsWith('https://') ||
          draft.image.startsWith('http://') ||
          draft.image.startsWith('data:image/'))
      ) {
        return {
          isDataUrl: draft.image.startsWith('data:image/'),
          url: draft.image,
        };
      }
      return { isDataUrl: false, url: undefined as string | undefined };
    })
  );

  // Enforce total data-URL byte budget safely below Firestore's 1 MiB ceiling
  const dataUrlIndices = resolvedImages
    .map((entry, idx) => (entry.isDataUrl && entry.url ? idx : -1))
    .filter((idx) => idx >= 0);

  if (dataUrlIndices.length > 0) {
    const totalDataUrlBytes = dataUrlIndices.reduce(
      (sum, idx) => sum + (resolvedImages[idx].url?.length || 0),
      0
    );

    if (totalDataUrlBytes > FIRESTORE_FALLBACK_PHOTO_BUDGET_BYTES) {
      const perPhotoTarget = Math.max(
        35 * 1024,
        Math.floor(FIRESTORE_FALLBACK_PHOTO_BUDGET_BYTES / dataUrlIndices.length)
      );
      await Promise.all(
        dataUrlIndices.map(async (idx) => {
          const rawUrl = resolvedImages[idx].url;
          if (rawUrl) {
            resolvedImages[idx].url = await recompressDataUrlToBudget(rawUrl, perPhotoTarget);
          }
        })
      );
    }

    let runningBytes = 0;
    for (const idx of dataUrlIndices) {
      const url = resolvedImages[idx].url;
      if (!url) continue;
      if (runningBytes + url.length <= 780 * 1024) {
        runningBytes += url.length;
      } else {
        resolvedImages[idx].url = undefined;
      }
    }
  }

  return validDrafts.map((draft, idx) => {
    const imgUrl = resolvedImages[idx]?.url;
    return {
      name: draft.name,
      ...(draft.nameEn ? { nameEn: draft.nameEn } : {}),
      ...(draft.nameAr ? { nameAr: draft.nameAr } : {}),
      price: draft.price,
      ...(imgUrl ? { image: imgUrl } : {}),
    };
  });
}

export function sanitizeBusinessProducts(raw: unknown): BusinessProduct[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: BusinessProduct[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as {
      name?: unknown;
      nameEn?: unknown;
      nameAr?: unknown;
      price?: unknown;
      image?: unknown;
    };
    const name = typeof record.name === 'string' ? record.name.trim().slice(0, 140) : '';
    const nameEn =
      typeof record.nameEn === 'string' && record.nameEn.trim()
        ? record.nameEn.trim().slice(0, 140)
        : undefined;
    const nameAr =
      typeof record.nameAr === 'string' && record.nameAr.trim()
        ? record.nameAr.trim().slice(0, 140)
        : undefined;
    const price = typeof record.price === 'string' ? record.price.trim().slice(0, 60) : '';
    const rawImg = typeof record.image === 'string' ? record.image.trim() : '';
    const validImg =
      rawImg.startsWith('https://') ||
      rawImg.startsWith('http://') ||
      rawImg.startsWith('data:image/')
        ? rawImg
        : undefined;
    if (name) {
      cleaned.push({
        name,
        ...(nameEn ? { nameEn } : {}),
        ...(nameAr ? { nameAr } : {}),
        price,
        ...(validImg ? { image: validImg } : {}),
      });
    }
  }
  return cleaned;
}

export function formatProductsSummary(products: BusinessProduct[]): string {
  return products
    .filter((p) => p.name.trim().length > 0)
    .map((p) => (p.price.trim() ? `${p.name.trim()} — ${p.price.trim()}` : p.name.trim()))
    .join(' | ');
}

export function formatAedPriceDisplay(rawPrice: string, isAr: boolean): string {
  const trimmed = rawPrice.trim();
  if (!trimmed) return isAr ? 'حسب الطلب' : 'On request';
  if (/aed|د\.?\s*إ|درهم/i.test(trimmed)) return trimmed;
  return isAr ? `${trimmed} درهم` : `${trimmed} AED`;
}
