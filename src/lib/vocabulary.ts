/**
 * Broad everyday vocabulary for open-vocabulary naming.
 * Each entry: label (what the user sees) and prompt (CLIP text phrase).
 * Grouped for readability; the flat list is what gets embedded.
 */
export type VocabEntry = { label: string; prompt: string };

const V = (label: string, prompt = `a ${label.toLowerCase()}`): VocabEntry => ({ label, prompt });

const UNCERTAIN: VocabEntry = { label: 'Unidentified object', prompt: 'an unidentified object' };

export const UNCERTAIN_LABEL = UNCERTAIN.label;

export const VOCABULARY: VocabEntry[] = [
  // Stationery & desk
  V('Pen'), V('Pencil'), V('Notebook'), V('Book'), V('Diary'), V('Scissors'), V('Stapler'),
  V('Tape dispenser'), V('Glue stick'), V('Eraser'), V('Marker'), V('Highlighter'), V('Ruler'),
  V('Paper clip'), V('Envelope'), V('Folder'), V('Clipboard'), V('Calculator'), V('Rubber stamp'),
  // Electronics
  V('Phone'), V('Laptop'), V('Tablet'), V('Monitor'), V('Keyboard'), V('Computer mouse'), V('Headphones'),
  V('Earbuds'), V('Remote control'), V('Television'), V('Camera'), V('Game controller'), V('Charger'),
  V('Power bank'), V('USB drive'), V('Smartwatch'), V('Speaker'), V('Printer'), V('Router'), V('Microphone'),
  V('Webcam'), V('Hard drive'), V('Digital clock'),
  // Personal accessories
  V('Wristwatch'), V('Eyeglasses'), V('Sunglasses'), V('Wallet'), V('Handbag'), V('Backpack'),
  V('Umbrella'), V('Keys'), V('Jewelry'), V('Necklace'), V('Ring'), V('Lipstick'), V('Perfume bottle'),
  V('Comb'), V('Hairbrush'), V('Toothbrush'), V('Razor'), V('Nail clippers'),
  // Kitchen & food
  V('Cup'), V('Mug'), V('Glass'), V('Bottle'), V('Plate'), V('Bowl'), V('Fork'), V('Knife'), V('Spoon'),
  V('Chopsticks'), V('Kettle'), V('Toaster'), V('Coffee maker'), V('Blender'), V('Microwave'), V('Refrigerator'),
  V('Frying pan'), V('Pot'), V('Cutting board'), V('Can opener'), V('Wine bottle'), V('Teapot'), V('Salt shaker'),
  V('Banana'), V('Apple'), V('Orange'), V('Pizza'), V('Bread'), V('Cake'), V('Donut'), V('Sandwich'),
  V('Egg'), V('Cheese'), V('Cookie'), V('Chocolate bar'), V('Candy'), V('Chips bag'),
  // Household items
  V('Chair'), V('Couch'), V('Table'), V('Bed'), V('Desk'), V('Lamp'), V('Candle'), V('Clock'),
  V('Mirror'), V('Vase'), V('Potted plant'), V('Picture frame'), V('Curtain'), V('Pillow'), V('Blanket'),
  V('Towel'), V('Basket'), V('Trash bin'), V('Broom'), V('Vacuum cleaner'), V('Iron'), V('Fan'),
  V('Air conditioner'), V('Door handle'), V('Drawer'), V('Shelf'), V('Coat rack'), V('Clothes hanger'),
  V('Laundry detergent'), V('Spray bottle'), V('Tissue box'), V('Soap dispenser'), V('Toilet'), V('Sink'),
  V('Bathtub'), V('Fire extinguisher'), V('Thermometer'), V('First aid kit'),
  // Tools & hardware
  V('Hammer'), V('Screwdriver'), V('Wrench'), V('Pliers'), V('Drill'), V('Saw'), V('Tape measure'),
  V('Flashlight'), V('Batteries'), V('Extension cord'), V('Light bulb'), V('Padlock'), V('Ladder'),
  V('Paintbrush'), V('Shovel'), V('Utility knife'),
  // Clothing & fabric
  V('Shirt'), V('T-shirt'), V('Jacket'), V('Coat'), V('Sweater'), V('Dress'), V('Pants'), V('Jeans'),
  V('Shorts'), V('Skirt'), V('Socks'), V('Shoes'), V('Sneakers'), V('Boots'), V('Sandals'), V('Slippers'),
  V('Scarf'), V('Gloves'), V('Hat'), V('Cap'), V('Belt'), V('Tie'), V('Necktie'), V('Apron'),
  // Sports & leisure
  V('Ball'), V('Soccer ball'), V('Basketball'), V('Tennis racket'), V('Baseball bat'), V('Bicycle'),
  V('Skateboard'), V('Helmet'), V('Dumbbell'), V('Yoga mat'), V('Jump rope'), V('Guitar'), V('Piano'),
  V('Violin'), V('Drum'), V('Toy'), V('Doll'), V('Teddy bear'), V('Puzzle'), V('Playing cards'),
  V('Board game'), V('Dice'), V('Bookshelf'),
  // Outdoor & misc
  V('Car'), V('Bus'), V('Truck'), V('Motorcycle'), V('Traffic light'), V('Stop sign'), V('Fire hydrant'),
  V('Bench'), V('Bird'), V('Cat'), V('Dog'), V('Horse'), V('Cow'), V('Sheep'), V('Flower'), V('Tree'),
  V('Leaf'), V('Rock'), V('Backpack strap'), V('Suitcase'), V('Luggage'), V('Shopping bag'), V('Box'),
  V('Package'), V('Newspaper'), V('Magazine'), V('Money'), V('Credit card'), V('ID card'), V('Ticket'),
  V('Purse'), V('Necklace stand'), V('Cigarette lighter'), V('Thermos'), V('Water bottle'), V('Straw'),
  V('Napkin'), V('Coaster'), V('Tray'), V('Jar'), V('Can'), V('Cork'), V('Keychain'), V('Badge'),
  V('Sticker'), V('Rubber band'), V('Safety pin'), V('Candle holder'), V('Incense holder'),
  // People
  V('Person'),
];

/**
 * Prompt ensembling: CLIP scores an image against every template variant of a
 * label; the best variant wins. This measurably improves recall on small,
 * handheld, and unusual-angle objects.
 */
const TEMPLATES: Array<(phrase: string) => string> = [
  (p) => p,
  (p) => `a photo of ${p}`,
  (p) => `a close-up photo of ${p}`,
];

export const PROMPTS: string[] = VOCABULARY.flatMap((v) => TEMPLATES.map((t) => t(v.prompt))).concat(
  TEMPLATES.map((t) => t(UNCERTAIN.prompt)),
);
export const LABELS: string[] = VOCABULARY.map((v) => v.label).concat(UNCERTAIN.label);
export const UNCERTAIN_INDEX = VOCABULARY.length;
