import type { DetectedObject as CocoPrediction } from '@tensorflow-models/coco-ssd';

export type DetectedObject = {
  id: string;
  name: string;
  /** Raw COCO class this box came from, empty when named by the extended recognizer. */
  rawClass: string;
  score: number;
  box: [number, number, number, number];
};

const FRIENDLY_NAMES: Record<string, string> = {
  person: 'Person',
  bicycle: 'Bicycle',
  car: 'Car',
  motorcycle: 'Motorcycle',
  bus: 'Bus',
  train: 'Train',
  truck: 'Truck',
  boat: 'Boat',
  'traffic light': 'Traffic light',
  'fire hydrant': 'Fire hydrant',
  'stop sign': 'Stop sign',
  'parking meter': 'Parking meter',
  bench: 'Bench',
  bird: 'Bird',
  cat: 'Cat',
  dog: 'Dog',
  horse: 'Horse',
  sheep: 'Sheep',
  cow: 'Cow',
  elephant: 'Elephant',
  bear: 'Bear',
  zebra: 'Zebra',
  giraffe: 'Giraffe',
  backpack: 'Backpack',
  umbrella: 'Umbrella',
  handbag: 'Handbag',
  tie: 'Tie',
  suitcase: 'Suitcase',
  frisbee: 'Frisbee',
  skis: 'Skis',
  snowboard: 'Snowboard',
  'sports ball': 'Sports ball',
  kite: 'Kite',
  'baseball bat': 'Baseball bat',
  'baseball glove': 'Baseball glove',
  skateboard: 'Skateboard',
  surfboard: 'Surfboard',
  'tennis racket': 'Tennis racket',
  bottle: 'Bottle',
  'wine glass': 'Wine glass',
  cup: 'Cup',
  fork: 'Fork',
  knife: 'Knife',
  spoon: 'Spoon',
  bowl: 'Bowl',
  banana: 'Banana',
  apple: 'Apple',
  sandwich: 'Sandwich',
  orange: 'Orange',
  broccoli: 'Broccoli',
  carrot: 'Carrot',
  'hot dog': 'Hot dog',
  pizza: 'Pizza',
  donut: 'Donut',
  cake: 'Cake',
  chair: 'Chair',
  couch: 'Couch',
  'potted plant': 'Potted plant',
  bed: 'Bed',
  'dining table': 'Table',
  toilet: 'Toilet',
  tv: 'Television',
  laptop: 'Laptop',
  mouse: 'Mouse',
  remote: 'Remote',
  keyboard: 'Keyboard',
  'cell phone': 'Phone',
  book: 'Book',
  clock: 'Clock',
  vase: 'Vase',
  scissors: 'Scissors',
  'teddy bear': 'Teddy bear',
  'hair drier': 'Hair dryer',
  toothbrush: 'Toothbrush',
};

export function toDetectedObjects(predictions: CocoPrediction[]): DetectedObject[] {
  return predictions.map((p, i) => ({
    id: `${p.class}-${i}`,
    name: FRIENDLY_NAMES[p.class] ?? p.class.replace(/\b\w/g, (c) => c.toUpperCase()),
    rawClass: p.class,
    score: p.score,
    box: [p.bbox[0], p.bbox[1], p.bbox[2], p.bbox[3]],
  }));
}

export function countByName(objects: DetectedObject[]): Array<{ name: string; count: number }> {
  const counts = new Map<string, number>();
  for (const o of objects) counts.set(o.name, (counts.get(o.name) ?? 0) + 1);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
