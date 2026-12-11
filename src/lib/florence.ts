import {
  Florence2ForConditionalGeneration,
  AutoProcessor,
  AutoTokenizer,
  RawImage,
  env,
} from '@huggingface/transformers';

export type FlorenceBox = { label: string; box: [number, number, number, number] };

export type ScanPhase = 'loading-model' | 'running';

type FlorenceModel = Awaited<ReturnType<typeof Florence2ForConditionalGeneration.from_pretrained>>;

let model: FlorenceModel | null = null;
let processor: Awaited<ReturnType<typeof AutoProcessor.from_pretrained>> | null = null;
let tokenizer: Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>> | null = null;
let loadPromise: Promise<void> | null = null;

const MODEL_ID = 'onnx-community/Florence-2-base-ft';

// q4/fp16 mix as measured in the evaluation probes; falls back to the default
// device when WebGPU init fails (e.g. browsers without WebGPU).
async function loadModel() {
  const dtype = { embed_tokens: 'fp16', vision_encoder: 'fp16', encoder_model: 'q4', decoder_model_merged: 'q4' } as const;
  try {
    return await Florence2ForConditionalGeneration.from_pretrained(MODEL_ID, { dtype, device: 'webgpu' });
  } catch {
    return Florence2ForConditionalGeneration.from_pretrained(MODEL_ID, { dtype });
  }
}

function ensureLoaded(): Promise<void> {
  if (!loadPromise) {
    loadPromise = (async () => {
      env.allowLocalModels = false;
      const [m, p, t] = await Promise.all([
        loadModel(),
        AutoProcessor.from_pretrained(MODEL_ID),
        AutoTokenizer.from_pretrained(MODEL_ID),
      ]);
      model = m;
      processor = p;
      tokenizer = t;
    })();
    loadPromise.catch(() => {
      loadPromise = null;
    });
  }
  return loadPromise;
}

/**
 * Parse "<OD>" output like "<s>pen<loc_531><loc_340><loc_723><loc_974>person<loc_421>...".
 * Coordinates are 0-999 relative to the model input; scale to the frame size.
 * The library's built-in parser returns null coordinates, so this is custom.
 */
function parseOd(raw: string, width: number, height: number): FlorenceBox[] {
  const re = /([a-zA-Z][a-zA-Z ]*)((?:<loc_\d+>){4})/g;
  const boxes: FlorenceBox[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw)) !== null) {
    const locs = [...match[2].matchAll(/<loc_(\d+)>/g)].map((x) => parseInt(x[1], 10));
    if (locs.length !== 4 || locs.some((v) => Number.isNaN(v))) continue;
    const x1 = Math.round((locs[0] / 999) * width);
    const y1 = Math.round((locs[1] / 999) * height);
    const x2 = Math.round((locs[2] / 999) * width);
    const y2 = Math.round((locs[3] / 999) * height);
    // Validate: sane ordering, inside the frame, non-degenerate area.
    if (x2 <= x1 || y2 <= y1) continue;
    const cx1 = Math.max(0, x1);
    const cy1 = Math.max(0, y1);
    const cx2 = Math.min(width - 1, x2);
    const cy2 = Math.min(height - 1, y2);
    if (cx2 - cx1 < 4 || cy2 - cy1 < 4) continue;
    const label = match[1].trim();
    if (!label) continue;
    boxes.push({ label, box: [cx1, cy1, cx2, cy2] });
  }
  return boxes;
}

export async function florenceScan(
  frame: HTMLCanvasElement,
  onPhase: (phase: ScanPhase) => void,
): Promise<{ boxes: FlorenceBox[]; seconds: number }> {
  onPhase('loading-model');
  await ensureLoaded();
  if (!model || !processor || !tokenizer) throw new Error('Model failed to load');

  onPhase('running');
  const image = await RawImage.fromCanvas(frame);
  const promptInput = '<OD>';
  const inputs = await processor(image, [promptInput]);
  const started = performance.now();
  const generated = await model.generate({ ...inputs, max_new_tokens: 1024 });
  const decoded = processor.batch_decode(generated as unknown as Parameters<typeof processor.batch_decode>[0], { skip_special_tokens: false });
  const raw = decoded[0] as string;
  const seconds = (performance.now() - started) / 1000;
  return { boxes: parseOd(raw, frame.width, frame.height), seconds };
}
