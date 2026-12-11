import type { ObjectDetection } from '@tensorflow-models/coco-ssd';
import type { DetectedObject } from './detections';

export { UNCERTAIN_LABEL } from './vocabulary';
import { LABELS, PROMPTS, UNCERTAIN_INDEX } from './vocabulary';

export type ClassificationResult = {
  /** The honest label to show: either a confident vocabulary label or "Unidentified object". */
  name: string;
  /** CLIP similarity margin between the top pick and the runner-up, used as the confidence signal. */
  margin: number;
};

/**
 * Regions with a COCO class we trust get named by COCO directly and skip CLIP.
 * Everything else (pen, watch, diary, ...) is named by CLIP against the vocabulary.
 */
const COCO_TRUSTED = new Set([
  'person', 'bicycle', 'car', 'motorcycle', 'bus', 'train', 'truck', 'boat',
  'traffic light', 'fire hydrant', 'stop sign', 'parking meter', 'bench', 'bird',
  'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe',
  'backpack', 'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee', 'skis',
  'snowboard', 'sports ball', 'kite', 'baseball bat', 'baseball glove',
  'skateboard', 'surfboard', 'tennis racket', 'bottle', 'wine glass', 'cup',
  'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple', 'sandwich', 'orange',
  'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake', 'chair', 'couch',
  'potted plant', 'bed', 'dining table', 'toilet', 'tv', 'laptop', 'mouse',
  'remote', 'keyboard', 'cell phone', 'book', 'clock', 'vase', 'scissors',
  'teddy bear', 'hair drier', 'toothbrush',
]);

const COCO_TO_LABEL: Record<string, string> = {
  person: 'Person', bicycle: 'Bicycle', car: 'Car', motorcycle: 'Motorcycle', bus: 'Bus',
  train: 'Train', truck: 'Truck', boat: 'Boat', 'traffic light': 'Traffic light',
  'fire hydrant': 'Fire hydrant', 'stop sign': 'Stop sign', 'parking meter': 'Parking meter',
  bench: 'Bench', bird: 'Bird', cat: 'Cat', dog: 'Dog', horse: 'Horse', sheep: 'Sheep',
  cow: 'Cow', elephant: 'Elephant', bear: 'Bear', zebra: 'Zebra', giraffe: 'Giraffe',
  backpack: 'Backpack', umbrella: 'Umbrella', handbag: 'Handbag', tie: 'Tie',
  suitcase: 'Suitcase', frisbee: 'Frisbee', skis: 'Skis', snowboard: 'Snowboard',
  'sports ball': 'Sports ball', kite: 'Kite', 'baseball bat': 'Baseball bat',
  'baseball glove': 'Baseball glove', skateboard: 'Skateboard', surfboard: 'Surfboard',
  'tennis racket': 'Tennis racket', bottle: 'Bottle', 'wine glass': 'Wine glass', cup: 'Cup',
  fork: 'Fork', knife: 'Knife', spoon: 'Spoon', bowl: 'Bowl', banana: 'Banana',
  apple: 'Apple', sandwich: 'Sandwich', orange: 'Orange', broccoli: 'Broccoli',
  carrot: 'Carrot', 'hot dog': 'Hot dog', pizza: 'Pizza', donut: 'Donut', cake: 'Cake',
  chair: 'Chair', couch: 'Couch', 'potted plant': 'Potted plant', bed: 'Bed',
  'dining table': 'Table', toilet: 'Toilet', tv: 'Television', laptop: 'Laptop',
  mouse: 'Mouse', remote: 'Remote', keyboard: 'Keyboard', 'cell phone': 'Phone',
  book: 'Book', clock: 'Clock', vase: 'Vase', scissors: 'Scissors',
  'teddy bear': 'Teddy bear', 'hair drier': 'Hair dryer', toothbrush: 'Toothbrush',
};

export function isCocoTrusted(cocoClass: string): boolean {
  return COCO_TRUSTED.has(cocoClass);
}

export function cocoLabel(cocoClass: string): string {
  return COCO_TO_LABEL[cocoClass] ?? cocoClass;
}

/** Vocabulary label for a raw COCO class, or null when the vocabulary has no match. */
export function cocoVocabLabel(cocoClass: string): string | null {
  const label = COCO_TO_LABEL[cocoClass];
  return label ?? null;
}

export const CLIP_LABELS = LABELS;
export const CLIP_PROMPTS = PROMPTS;
export const CLIP_UNCERTAIN_INDEX = UNCERTAIN_INDEX;
export type { DetectedObject };
export type { ObjectDetection };
