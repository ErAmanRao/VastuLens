import {
  CLIPTextModelWithProjection,
  CLIPVisionModelWithProjection,
  AutoProcessor,
  AutoTokenizer,
  RawImage,
  env,
} from '@huggingface/transformers';
import { CLIP_LABELS, CLIP_PROMPTS, CLIP_UNCERTAIN_INDEX, cocoVocabLabel, type ClassificationResult } from './classifier';
import type { DetectedObject } from './detections';

export type ClipStatus = 'idle' | 'loading' | 'ready' | 'failed';

let visionModel: CLIPVisionModelWithProjection | null = null;
let processor: Awaited<ReturnType<typeof AutoProcessor.from_pretrained>> | null = null;
let textEmbedData: Float32Array | null = null;
let textEmbedDim = 0;
let textNorms: Float32Array | null = null;
let loadPromise: Promise<void> | null = null;
let statusListener: ((s: ClipStatus) => void) | null = null;
let currentStatus: ClipStatus = 'idle';

const MODEL_ID = 'Xenova/clip-vit-base-patch16';
const MIN_MARGIN = 0.015;
// How much better a CLIP label must beat the COCO guess before overriding it.
const CORRECTION_MARGIN = 0.02;
// A COCO score at or above this counts as a confident detector prediction.
const CONFIDENT_COCO_SCORE = 0.5;
const PROMPTS_PER_LABEL = 3;

function setStatus(s: ClipStatus) {
  currentStatus = s;
  statusListener?.(s);
}

export function getClipStatus(): ClipStatus {
  return currentStatus;
}

export function onClipStatus(listener: (s: ClipStatus) => void): () => void {
  statusListener = listener;
  return () => {
    if (statusListener === listener) statusListener = null;
  };
}

export function preloadClip(): Promise<void> {
  if (!loadPromise) {
    setStatus('loading');
    loadPromise = (async () => {
      env.allowLocalModels = false;
      const [v, t, p, tok] = await Promise.all([
        CLIPVisionModelWithProjection.from_pretrained(MODEL_ID, { dtype: 'q8' }),
        CLIPTextModelWithProjection.from_pretrained(MODEL_ID, { dtype: 'q8' }),
        AutoProcessor.from_pretrained(MODEL_ID),
        AutoTokenizer.from_pretrained(MODEL_ID),
      ]);
      visionModel = v;
      processor = p;

      const out = await t(await tok(CLIP_PROMPTS, { padding: true, truncation: true }));
      const embeds = out.text_embeds;
      const [n, d] = embeds.dims as [number, number];
      textEmbedData = embeds.data as Float32Array;
      textEmbedDim = d;
      textNorms = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let j = 0; j < d; j++) sum += textEmbedData[i * d + j] ** 2;
        textNorms[i] = Math.sqrt(sum);
      }
      setStatus('ready');
    })();
    loadPromise.catch(() => {
      loadPromise = null;
      setStatus('failed');
    });
  }
  return loadPromise;
}

export function retryClip(): Promise<void> {
  loadPromise = null;
  setStatus('idle');
  return preloadClip();
}

export function clipReady(): boolean {
  return currentStatus === 'ready' && textEmbedData !== null;
}

/** Cosine similarity between one image embedding and every pre-embedded vocabulary prompt. */
/**
 * Best cosine similarity per label across its prompt templates (templates for
 * a label are contiguous in CLIP_PROMPTS, same order as CLIP_LABELS, with the
 * uncertain prompts last).
 */
function similarities(imageEmbed: Float32Array): Float32Array {
  let imageNorm = 0;
  for (let j = 0; j < textEmbedDim; j++) imageNorm += imageEmbed[j] * imageEmbed[j];
  imageNorm = Math.sqrt(imageNorm) || 1;
  const out = new Float32Array(CLIP_LABELS.length);
  for (let i = 0; i < CLIP_PROMPTS.length; i++) {
    let dot = 0;
    for (let j = 0; j < textEmbedDim; j++) dot += imageEmbed[j] * (textEmbedData as Float32Array)[i * textEmbedDim + j];
    const cosine = dot / (imageNorm * (textNorms as Float32Array)[i]);
    const labelIdx = i < CLIP_UNCERTAIN_INDEX
      ? Math.floor(i / PROMPTS_PER_LABEL)
      : CLIP_UNCERTAIN_INDEX;
    if (cosine > out[labelIdx]) out[labelIdx] = cosine;
  }
  return out;
}

export async function classifyRegions(
  canvas: HTMLCanvasElement,
  boxes: Array<{ x: number; y: number; w: number; h: number }>,
  objects: DetectedObject[],
): Promise<(ClassificationResult | null)[]> {
  if (!clipReady() || boxes.length === 0) return boxes.map(() => null);

  // 1. Crop each region square with ~12% context margin so object edges survive.
  const crops = boxes.map(({ x, y, w, h }) => {
    const side = Math.max(w, h) * 1.12;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const sx = Math.max(0, cx - side / 2);
    const sy = Math.max(0, cy - side / 2);
    const drawW = Math.min(side, canvas.width - sx);
    const drawH = Math.min(side, canvas.height - sy);
    const crop = document.createElement('canvas');
    crop.width = 224;
    crop.height = 224;
    const ctx = crop.getContext('2d') as CanvasRenderingContext2D;
    ctx.drawImage(canvas, sx, sy, drawW, drawH, 0, 0, 224, 224);
    return crop;
  });

  // 2. Batch all crops through the image encoder in one pass.
  const images = await Promise.all(crops.map((c) => RawImage.fromCanvas(c)));
  const inputs = await (processor as NonNullable<typeof processor>)(images);
  const out = await (visionModel as NonNullable<typeof visionModel>)(inputs);
  const embeds = out.image_embeds;
  const [n, d] = embeds.dims as [number, number];

  // 3. Score each region against the vocabulary, honestly reporting weak evidence.
  const results: (ClassificationResult | null)[] = [];
  for (let b = 0; b < n; b++) {
    const row = embeds.data.subarray(b * d, (b + 1) * d) as Float32Array;
    // Score every prompt in cosine space in one pass, then pick the best two.
    const cosines = similarities(row);
    let bestIdx = -1;
    let bestCosine = -Infinity;
    let secondCosine = -Infinity;
    for (let i = 0; i < CLIP_LABELS.length; i++) {
      if (i === CLIP_UNCERTAIN_INDEX) continue;
      if (cosines[i] > bestCosine) {
        secondCosine = bestCosine;
        bestCosine = cosines[i];
        bestIdx = i;
      } else if (cosines[i] > secondCosine) {
        secondCosine = cosines[i];
      }
    }
    const uncertainCosine = cosines[CLIP_UNCERTAIN_INDEX];
    const margin = bestCosine - secondCosine;

    // Review the COCO guess instead of trusting it: a detector box is good
    // evidence the object is there, but its class is frequently wrong
    // (e.g. pen -> toothbrush, cap -> computer mouse). The COCO name survives
    // only when no vocabulary label clearly beats its own vocabulary entry.
    const rawClass = objects[b]?.rawClass ?? '';
    const vocabLabel = rawClass ? cocoVocabLabel(rawClass) : null;
    if (vocabLabel) {
      const vocabIdx = CLIP_LABELS.indexOf(vocabLabel);
      const cocoCosine = vocabIdx >= 0 ? cosines[vocabIdx] : -Infinity;
      const corrected = bestCosine - cocoCosine > CORRECTION_MARGIN;
      if (corrected && margin >= MIN_MARGIN && uncertainCosine < bestCosine) {
        results.push({ name: CLIP_LABELS[bestIdx], margin });
      } else if (!corrected) {
        results.push({ name: vocabLabel, margin: Math.max(margin, CORRECTION_MARGIN) });
      } else if (rawClass === 'person' && (objects[b].score ?? 0) >= CONFIDENT_COCO_SCORE) {
        // CLIP crops of people score noisily (framing, background), so an
        // uncertain review must not discard a confident COCO person detection.
        results.push({ name: vocabLabel, margin });
      } else {
        results.push({ name: 'Unidentified object', margin });
      }
      continue;
    }

    // Regions with no COCO vocabulary match (e.g. diary, wristwatch): the
    // generic "an object" prompt is the quality check — if it is at least as
    // similar as the best specific label, the crop is not a nameable object.
    if (margin < MIN_MARGIN || uncertainCosine >= bestCosine) {
      results.push({ name: 'Unidentified object', margin });
    } else {
      results.push({ name: CLIP_LABELS[bestIdx], margin });
    }
  }
  return results;
}
