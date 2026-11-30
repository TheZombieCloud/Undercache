/*
 * A site is one island (or a few) on a 36 x 40 grid, a dozen screens of map, so there is
 * room for a great many caches. It is generated from a seed, so the same day gives the
 * same island everywhere. Its size, shape and theme come from the seed too: see
 * `recipeOf`. Nothing here knows where caches are.
 *
 * Tiles:  '~' water (the sea, and lakes, ponds and rivers inland)
 *         '.' sand   'g' grass   't' woods   'r' rock
 *         'f' meadow in flower   'm' marsh   'c' a ploughed field   'h' high ground
 */

export const W = 36;
export const H = 40;
export const CELLS = W * H;
/**
 * The letters of the grid's columns, west to east. I and O are left out, as on real
 * map grids, so a square's name can't be misread (O6 looks like 06, I1 like 11). After
 * Z the columns go on as AA, AB and so on.
 */
export const COLUMNS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
/** Every column's name, west to east. */
export const COLUMN_NAMES: readonly string[] = Array.from({ length: W }, (_, x) => (x < COLUMNS.length ? COLUMNS[x]! : `A${COLUMNS[x - COLUMNS.length]!}`));
/** A column's name: A is the west edge. */
export const columnName = (x: number): string => COLUMN_NAMES[x] ?? '?';
/** Open sea all round: nothing is ever land this close to the edge of the sheet. */
export const RING = 3;
export type Tile = '~' | '.' | 'g' | 't' | 'r' | 'f' | 'm' | 'c' | 'h';
/** The plain ground a tile counts as, for what likes to stand on it: a meadow, a marsh and a field are grass, high ground is rock. */
export const groundLike = (t: string | undefined): Tile => (t === 'f' || t === 'm' || t === 'c' ? 'g' : t === 'h' ? 'r' : t === '.' || t === 't' || t === 'r' || t === '~' ? t : 'g');

export const LANDMARK_KINDS = [
  // seaside and countryside: the first twelve
  'lighthouse',
  'tower',
  'windmill',
  'well',
  'camp',
  'stones',
  'wreck',
  'sign',
  'hut',
  'statue',
  'ring',
  'anchor',
  // the shore
  'boat',
  'buoy',
  'bones',
  'skull',
  'cannon',
  'barrels',
  'crab',
  'helmet',
  'jetty',
  'sub',
  'parasol',
  'castle',
  'flag',
  'bell',
  'tentacle',
  // a farm and a village
  'scarecrow',
  'hay',
  'pumpkin',
  'hive',
  'cart',
  'pump',
  'sunflower',
  'apple',
  'stump',
  'tent',
  'postbox',
  'lamp',
  'kennel',
  'washing',
  'snowman',
  // old and strange
  'arch',
  'columns',
  'obelisk',
  'pyramid',
  'moai',
  'sundial',
  'fountain',
  'graves',
  'totem',
  'shrine',
  'throne',
  'cauldron',
  'crystal',
  'egg',
  'deadtree',
  // things with no business on an island
  'piano',
  'gramophone',
  'clock',
  'bath',
  'teapot',
  'door',
  'armchair',
  'phone',
  'rocket',
  'saucer',
  'robot',
  'telescope',
  'balloon',
  'train',
  'chess',
  // giants: each takes up three squares by two
  'dino',
  'volcano',
  'keep',
  'galleon',
  'oak',
  // more for the shore
  'palm',
  'bottle',
  'starfish',
  'surfboard',
  'deckchair',
  'lobsterpot',
  'wheel',
  'lifering',
  'crate',
  'gull',
  'seal',
  'penguin',
  'lantern',
  'net',
  'bucket',
  'beachball',
  'flamingo',
  'coral',
  'hammock',
  'tiki',
  'parrot',
  'raft',
  'lifeguard',
  // more for the farm
  'cow',
  'sheep',
  'pig',
  'hen',
  'duck',
  'goat',
  'horse',
  'cat',
  'dog',
  'rabbit',
  'fox',
  'owl',
  'churn',
  'wateringcan',
  'bench',
  'birdhouse',
  'vane',
  'corn',
  'cabbages',
  'swing',
  'anvil',
  'stall',
  'ladder',
  // more for the ruins
  'urn',
  'sarcophagus',
  'altar',
  'dolmen',
  'swordstone',
  'shield',
  'catapult',
  'brazier',
  'dragonskull',
  'runestone',
  'hourglass',
  'gong',
  'ammonite',
  'meteorite',
  'geyser',
  'cave',
  'mine',
  'idol',
  'tablet',
  'pawprint',
  // more for the odd corner
  'jukebox',
  'television',
  'fridge',
  'trafficlight',
  'vending',
  'arcade',
  'typewriter',
  'key',
  'dice',
  'rook',
  'tophat',
  'bed',
  'mirror',
  'carousel',
  'globe',
  'gumball',
  'lavalamp',
  'magnet',
  'duckie',
  'cake',
  'gift',
  'easel',
  'drum',
  'harp',
  // more giants
  'barn',
  'sphinx',
  'ferris',
  'bigtop',
  'temple',
  'whale',
  'lander',
  'crater',
  'greenhouse',
  'pagoda',
  // things of other shapes: long, tall, bent, or with a square left open inside
  'croc',
  'longship',
  'snake',
  'dragon',
  'wall',
  'bus',
  'plane',
  'rainbow',
  'henge',
  'maze',
  'greatpyramid',
  'elephant',
  'giraffe',
  'beanstalk',
  'airship',
  'tortoise',
  'aqueduct',
  'avenue',
  'tracks',
  'chessboard',
  'coaster',
  'boardwalk',
  'log',
  'igloo',
  'mast',
  'tractor',
  'bouncy',
  'caterpillar',
  // stands on a river, not on land
  'bridge',
  // The things of the newer worlds. This part of the list, and the three like it below, are written by scripts/art/all.mjs
  // from each world's own file in scripts/art: don't edit them here.
  // <worlds:kinds>
  // the frost world
  'polarbear',
  'walrus',
  'sled',
  'icehole',
  'snowfort',
  'reindeer',
  'skates',
  'iceswan',
  'cocoa',
  'skis',
  'hotspring',
  'yeti',
  'cabin',
  'mammoth',
  'icepalace',
  // the volcano world
  'lavapool',
  'obsidian',
  'salamander',
  'phoenix',
  'hydrant',
  'forge',
  'golem',
  'chimney',
  'imp',
  'ruby',
  'thermometer',
  'fireworks',
  'marshmallow',
  'sleepingdragon',
  'causeway',
  // the jungle world
  'toucan',
  'monkey',
  'tiger',
  'banana',
  'bamboo',
  'mask',
  'canoe',
  'rafflesia',
  'frog',
  'butterfly',
  'chameleon',
  'pineapple',
  'sloth',
  'treehouse',
  'waterfall',
  // the desert world
  'cactus',
  'camel',
  'scorpion',
  'vulture',
  'genielamp',
  'carpet',
  'tumbleweed',
  'snakebasket',
  'domedtower',
  'buggy',
  'sandworm',
  'mummy',
  'meerkat',
  'armadillo',
  'caravan',
  'oasis',
  // the haunted world
  'ghost',
  'gargoyle',
  'bat',
  'crypt',
  'witchhat',
  'broom',
  'spider',
  'crow',
  'candles',
  'potions',
  'skeleton',
  'wolf',
  'organ',
  'greenflame',
  'zombiehand',
  'hauntedhouse',
  'web',
  // </worlds:kinds>
  // props for the Keeper's scenes: placed by hand, never by the generator (they have no home). New kinds go here, at the very end:
  // a player's field guide is kept by position in this list, so nothing above may move.
  'table',
  'chair',
  'footprints',
  'headstone',
  'arrowsign',
] as const;
export type LandmarkKind = (typeof LANDMARK_KINDS)[number];

/** The colours of paint a thing can come in. */
export const PAINTS = ['red', 'blue', 'yellow', 'green', 'purple'] as const;
export type Tint = (typeof PAINTS)[number];

/**
 * What stands on islands. There are 177 kinds and an island gets 15 to 33 of them, so every
 * island is a different splice, and a riddle has that much more to point at.
 *
 * `name` is the plain name, shown when a player taps the thing. `home` is the ground
 * it likes (none at all for a prop that is only placed by hand: see `byHand`). One with `tints` comes in several colours of paint; one with `points`
 * faces east or west.
 *
 * One with a `shape` takes up more than a square. The shape is drawn in rows from the
 * north: '#' is a square it stands on, 'o' is a square it leaves open (the ground under
 * a rainbow, the middle of a ring of stones: nothing else stands there, and a cache can
 * be buried in it), and '.' is no part of it. See `spanOf` for which square is its own.
 */
type Thing = { name: string; home: readonly Tile[]; tints?: true; points?: true; shape?: readonly string[] };
const SIX = ['###', '###'] as const;

export const THINGS: Record<LandmarkKind, Thing> = {
  lighthouse: { name: 'Lighthouse', home: ['.'] },
  tower: { name: 'Broken tower', home: ['r', 'g'] },
  windmill: { name: 'Windmill', home: ['g'] },
  well: { name: 'Old well', home: ['g'] },
  camp: { name: 'Campfire', home: ['g', 't'] },
  stones: { name: 'Standing stones', home: ['g', 'r'] },
  wreck: { name: 'Shipwreck', home: ['.'] },
  sign: { name: 'Signpost', home: ['g'] },
  hut: { name: 'Hut', home: ['g', 't'] },
  statue: { name: 'Statue', home: ['g', 'r'] },
  ring: { name: 'Mushroom ring', home: ['t', 'g'] },
  anchor: { name: 'Anchor', home: ['.'] },

  boat: { name: 'Rowboat', home: ['.'], tints: true },
  buoy: { name: 'Buoy', home: ['.'] },
  bones: { name: 'Whale bones', home: ['.'] },
  skull: { name: 'Skull rock', home: ['r', '.'] },
  cannon: { name: 'Cannon', home: ['.', 'g'], points: true },
  barrels: { name: 'Barrels', home: ['.', 'g'] },
  crab: { name: 'Giant crab', home: ['.'] },
  helmet: { name: 'Diving helmet', home: ['.'] },
  jetty: { name: 'Jetty', home: ['.'] },
  sub: { name: 'Submarine', home: ['.'] },
  parasol: { name: 'Parasol', home: ['.'], tints: true },
  castle: { name: 'Sandcastle', home: ['.'] },
  flag: { name: 'Flag', home: ['g', '.', 'r'], tints: true },
  bell: { name: 'Bell', home: ['g', '.'] },
  tentacle: { name: 'Tentacle', home: ['.'] },

  scarecrow: { name: 'Scarecrow', home: ['g'] },
  hay: { name: 'Haystack', home: ['g'] },
  pumpkin: { name: 'Pumpkin', home: ['g'] },
  hive: { name: 'Beehive', home: ['g', 't'] },
  cart: { name: 'Cart', home: ['g'] },
  pump: { name: 'Water pump', home: ['g'] },
  sunflower: { name: 'Sunflower', home: ['g'] },
  apple: { name: 'Apple tree', home: ['g', 't'] },
  stump: { name: 'Tree stump', home: ['t', 'g'] },
  tent: { name: 'Tent', home: ['g', 't'], tints: true },
  postbox: { name: 'Postbox', home: ['g'] },
  lamp: { name: 'Street lamp', home: ['g'] },
  kennel: { name: 'Kennel', home: ['g'] },
  washing: { name: 'Washing line', home: ['g'] },
  snowman: { name: 'Snowman', home: ['g', 'r'] },

  arch: { name: 'Stone arch', home: ['g', 'r'] },
  columns: { name: 'Columns', home: ['g', 'r'] },
  obelisk: { name: 'Obelisk', home: ['r', 'g'] },
  pyramid: { name: 'Pyramid', home: ['.', 'r'] },
  moai: { name: 'Stone head', home: ['g', 'r'] },
  sundial: { name: 'Sundial', home: ['g'] },
  fountain: { name: 'Fountain', home: ['g'] },
  graves: { name: 'Graves', home: ['g', 't'] },
  totem: { name: 'Totem pole', home: ['g', 't'] },
  shrine: { name: 'Red gate', home: ['g', 'r'] },
  throne: { name: 'Throne', home: ['r', 'g'] },
  cauldron: { name: 'Cauldron', home: ['t', 'g'] },
  crystal: { name: 'Crystals', home: ['r'] },
  egg: { name: 'Giant egg', home: ['r', 'g'] },
  deadtree: { name: 'Dead tree', home: ['r', 'g', 't'] },

  piano: { name: 'Piano', home: ['g'] },
  gramophone: { name: 'Gramophone', home: ['g'] },
  clock: { name: 'Grandfather clock', home: ['g'] },
  bath: { name: 'Bathtub', home: ['g', '.'] },
  teapot: { name: 'Teapot', home: ['g'] },
  door: { name: 'Door', home: ['g', 'r'], tints: true },
  armchair: { name: 'Armchair', home: ['g'] },
  phone: { name: 'Phone box', home: ['g'] },
  rocket: { name: 'Rocket', home: ['g', 'r', '.'] },
  saucer: { name: 'Flying saucer', home: ['g', '.'] },
  robot: { name: 'Robot', home: ['g', 'r'] },
  telescope: { name: 'Telescope', home: ['r', 'g'], points: true },
  balloon: { name: 'Balloon', home: ['g'], tints: true },
  train: { name: 'Steam engine', home: ['g'], points: true },
  chess: { name: 'Chess knight', home: ['g'] },

  dino: { name: 'Dinosaur bones', home: ['.', 'g', 'r'], shape: SIX },
  volcano: { name: 'Volcano', home: ['r', 'g'], shape: SIX },
  keep: { name: 'Castle ruin', home: ['g', 'r'], shape: SIX },
  galleon: { name: 'Galleon', home: ['.'], shape: SIX },
  oak: { name: 'Great oak', home: ['g', 't'], shape: SIX },

  palm: { name: 'Palm tree', home: ['.'] },
  bottle: { name: 'Bottle', home: ['.'] },
  starfish: { name: 'Starfish', home: ['.'] },
  surfboard: { name: 'Surfboard', home: ['.'] },
  deckchair: { name: 'Deckchair', home: ['.'] },
  lobsterpot: { name: 'Lobster pot', home: ['.'] },
  wheel: { name: 'Ship’s wheel', home: ['.'] },
  lifering: { name: 'Life ring', home: ['.'] },
  crate: { name: 'Crate', home: ['.'] },
  gull: { name: 'Seagull', home: ['.'] },
  seal: { name: 'Seal', home: ['.'] },
  penguin: { name: 'Penguin', home: ['.'] },
  lantern: { name: 'Lantern', home: ['.'] },
  net: { name: 'Fishing net', home: ['.'] },
  bucket: { name: 'Bucket and spade', home: ['.'] },
  beachball: { name: 'Beach ball', home: ['.'] },
  flamingo: { name: 'Flamingo', home: ['.'] },
  coral: { name: 'Coral', home: ['.'] },
  hammock: { name: 'Hammock', home: ['.'] },
  tiki: { name: 'Tiki torch', home: ['.'] },
  parrot: { name: 'Parrot', home: ['.'] },
  raft: { name: 'Raft', home: ['.'] },
  lifeguard: { name: 'Lifeguard chair', home: ['.'] },

  cow: { name: 'Cow', home: ['g'] },
  sheep: { name: 'Sheep', home: ['g'] },
  pig: { name: 'Pig', home: ['g'] },
  hen: { name: 'Hen', home: ['g'] },
  duck: { name: 'Duck', home: ['g'] },
  goat: { name: 'Goat', home: ['g'] },
  horse: { name: 'Horse', home: ['g'] },
  cat: { name: 'Cat', home: ['g'] },
  dog: { name: 'Dog', home: ['g'] },
  rabbit: { name: 'Rabbit', home: ['g'] },
  fox: { name: 'Fox', home: ['g'] },
  owl: { name: 'Owl', home: ['g'] },
  churn: { name: 'Milk churn', home: ['g'] },
  wateringcan: { name: 'Watering can', home: ['g'] },
  bench: { name: 'Bench', home: ['g'] },
  birdhouse: { name: 'Birdhouse', home: ['g'] },
  vane: { name: 'Weather vane', home: ['g'] },
  corn: { name: 'Corn', home: ['g'] },
  cabbages: { name: 'Cabbages', home: ['g'] },
  swing: { name: 'Swing', home: ['g'] },
  anvil: { name: 'Anvil', home: ['g'] },
  stall: { name: 'Market stall', home: ['g'] },
  ladder: { name: 'Ladder', home: ['g'] },

  urn: { name: 'Urn', home: ['g', 'r'] },
  sarcophagus: { name: 'Sarcophagus', home: ['g', 'r'] },
  altar: { name: 'Altar', home: ['g', 'r'] },
  dolmen: { name: 'Dolmen', home: ['g', 'r'] },
  swordstone: { name: 'Sword in the stone', home: ['g', 'r'] },
  shield: { name: 'Shield', home: ['g', 'r'] },
  catapult: { name: 'Catapult', home: ['g', 'r'] },
  brazier: { name: 'Brazier', home: ['g', 'r'] },
  dragonskull: { name: 'Horned skull', home: ['g', 'r'] },
  runestone: { name: 'Rune stone', home: ['g', 'r'] },
  hourglass: { name: 'Hourglass', home: ['g', 'r'] },
  gong: { name: 'Gong', home: ['g', 'r'] },
  ammonite: { name: 'Ammonite', home: ['g', 'r'] },
  meteorite: { name: 'Meteorite', home: ['g', 'r'] },
  geyser: { name: 'Geyser', home: ['g', 'r'] },
  cave: { name: 'Cave', home: ['g', 'r'] },
  mine: { name: 'Mine', home: ['g', 'r'] },
  idol: { name: 'Golden idol', home: ['g', 'r'] },
  tablet: { name: 'Stone tablet', home: ['g', 'r'] },
  pawprint: { name: 'Giant footprint', home: ['g', 'r'] },

  jukebox: { name: 'Jukebox', home: ['g'] },
  television: { name: 'Television', home: ['g'] },
  fridge: { name: 'Fridge', home: ['g'] },
  trafficlight: { name: 'Traffic light', home: ['g'] },
  vending: { name: 'Vending machine', home: ['g'] },
  arcade: { name: 'Arcade cabinet', home: ['g'] },
  typewriter: { name: 'Typewriter', home: ['g'] },
  key: { name: 'Giant key', home: ['g'] },
  dice: { name: 'Dice', home: ['g'] },
  rook: { name: 'Chess rook', home: ['g'] },
  tophat: { name: 'Top hat', home: ['g'] },
  bed: { name: 'Bed', home: ['g'] },
  mirror: { name: 'Mirror', home: ['g'] },
  carousel: { name: 'Carousel horse', home: ['g'] },
  globe: { name: 'Globe', home: ['g'] },
  gumball: { name: 'Gumball machine', home: ['g'] },
  lavalamp: { name: 'Lava lamp', home: ['g'] },
  magnet: { name: 'Magnet', home: ['g'] },
  duckie: { name: 'Rubber duck', home: ['g'] },
  cake: { name: 'Cake', home: ['g'] },
  gift: { name: 'Gift', home: ['g'] },
  easel: { name: 'Easel', home: ['g'] },
  drum: { name: 'Drum', home: ['g'] },
  harp: { name: 'Harp', home: ['g'] },

  barn: { name: 'Barn', home: ['g'], shape: SIX },
  sphinx: { name: 'Sphinx', home: ['.', 'r'], shape: SIX },
  ferris: { name: 'Ferris wheel', home: ['g'], shape: SIX },
  bigtop: { name: 'Big top', home: ['g'], shape: SIX },
  temple: { name: 'Temple', home: ['g', 'r'], shape: SIX },
  whale: { name: 'Whale', home: ['.'], shape: SIX },
  lander: { name: 'Moon lander', home: ['r', 'g'], shape: SIX },
  crater: { name: 'Crater', home: ['r', 'g'], shape: SIX },
  greenhouse: { name: 'Greenhouse', home: ['g'], shape: SIX },
  pagoda: { name: 'Pagoda', home: ['g', 'r'], shape: SIX },

  croc: { name: 'Crocodile', home: ['.', 'g'], shape: ['##'] },
  longship: { name: 'Longship', home: ['.'], shape: ['####'] },
  snake: { name: 'Giant snake', home: ['g', 'r', '.'], shape: ['.###', '##..'] },
  dragon: { name: 'Paper dragon', home: ['g'], shape: ['#####'] },
  wall: { name: 'Ruined wall', home: ['g', 'r'], shape: ['#..', '#..', '###'] },
  bus: { name: 'Red bus', home: ['g'], shape: ['##'] },
  plane: { name: 'Crashed plane', home: ['g', '.', 'r'], shape: ['.#.', '###', '.#.'] },
  rainbow: { name: 'Rainbow', home: ['g'], shape: ['###', '#o#'] },
  henge: { name: 'Great stone ring', home: ['g', 'r'], shape: ['###', '#o#', '###'] },
  maze: { name: 'Hedge maze', home: ['g'], shape: ['###', '###', '###'] },
  greatpyramid: { name: 'Great pyramid', home: ['.', 'r', 'g'], shape: ['####', '####', '####'] },
  elephant: { name: 'Elephant', home: ['g', '.'], shape: ['##', '##'] },
  giraffe: { name: 'Giraffe', home: ['g'], shape: ['#', '#'] },
  beanstalk: { name: 'Beanstalk', home: ['g'], shape: ['#', '#', '#'] },
  airship: { name: 'Airship', home: ['g', '.'], shape: ['####', '####'] },
  tortoise: { name: 'Giant tortoise', home: ['.', 'g'], shape: ['##', '##'] },
  aqueduct: { name: 'Aqueduct', home: ['g', 'r'], shape: ['####'] },
  avenue: { name: 'Avenue of poplars', home: ['g'], shape: ['#', '#', '#', '#'] },
  tracks: { name: 'Dinosaur tracks', home: ['.', 'g', 'r'], shape: ['#..', '.#.', '..#'] },
  chessboard: { name: 'Chessboard', home: ['g'], shape: ['##', '##'] },
  coaster: { name: 'Roller coaster', home: ['g'], shape: ['####', '####'] },
  boardwalk: { name: 'Boardwalk', home: ['.'], shape: ['#####'] },
  log: { name: 'Fallen tree', home: ['g', 't'], shape: ['###'] },
  igloo: { name: 'Igloo', home: ['r', 'g'], shape: ['##', '##'] },
  mast: { name: 'Radio mast', home: ['g', 'r'], shape: ['#', '#', '#'] },
  tractor: { name: 'Tractor', home: ['g'], shape: ['##'] },
  bouncy: { name: 'Bouncy castle', home: ['g'], shape: ['##', '##'] },
  caterpillar: { name: 'Giant caterpillar', home: ['g'], shape: ['###'] },

  bridge: { name: 'Bridge', home: ['~'] },

  // <worlds:things>
  polarbear: { name: 'Polar bear', home: ['g', '.'] },
  walrus: { name: 'Walrus', home: ['.'] },
  sled: { name: 'Sled', home: ['g'] },
  icehole: { name: 'Fishing hole', home: ['g', '.'] },
  snowfort: { name: 'Snow fort', home: ['g'] },
  reindeer: { name: 'Reindeer', home: ['g', 't'] },
  skates: { name: 'Ice skates', home: ['g', '.'] },
  iceswan: { name: 'Ice sculpture', home: ['g', 'r'] },
  cocoa: { name: 'Mug of cocoa', home: ['g'] },
  skis: { name: 'Skis', home: ['g'] },
  hotspring: { name: 'Hot spring', home: ['r', 'g'] },
  yeti: { name: 'Yeti', home: ['r', 'g'] },
  cabin: { name: 'Log cabin', home: ['g', 't'] },
  mammoth: { name: 'Woolly mammoth', home: ['g'], shape: ['##', '##'] },
  icepalace: { name: 'Ice palace', home: ['r', 'g'], shape: ['.#.', '###'] },

  lavapool: { name: 'Lava pool', home: ['r', 'g'] },
  obsidian: { name: 'Obsidian', home: ['r'] },
  salamander: { name: 'Fire salamander', home: ['r', 'g'] },
  phoenix: { name: 'Phoenix', home: ['r'] },
  hydrant: { name: 'Fire hydrant', home: ['g', '.'] },
  forge: { name: 'Forge', home: ['g', 'r'] },
  golem: { name: 'Rock golem', home: ['r', 'g'] },
  chimney: { name: 'Smoking chimney', home: ['r'] },
  imp: { name: 'Imp', home: ['r', 'g'] },
  ruby: { name: 'Giant ruby', home: ['r', 'g'] },
  thermometer: { name: 'Thermometer', home: ['g', '.'] },
  fireworks: { name: 'Fireworks', home: ['g', '.'] },
  marshmallow: { name: 'Marshmallow', home: ['g', '.'] },
  sleepingdragon: { name: 'Sleeping dragon', home: ['r', 'g'], shape: ['####', '####'] },
  causeway: { name: 'Stone causeway', home: ['.', 'r'], shape: ['####'] },

  toucan: { name: 'Toucan', home: ['t', 'g'] },
  monkey: { name: 'Monkey', home: ['t', 'g'] },
  tiger: { name: 'Tiger', home: ['g', 't'] },
  banana: { name: 'Banana tree', home: ['g', 't'] },
  bamboo: { name: 'Bamboo', home: ['g', 't'] },
  mask: { name: 'Wooden mask', home: ['g', 't'] },
  canoe: { name: 'Canoe', home: ['.'] },
  rafflesia: { name: 'Giant flower', home: ['t', 'g'] },
  frog: { name: 'Frog', home: ['g', '.'] },
  butterfly: { name: 'Giant butterfly', home: ['g'] },
  chameleon: { name: 'Chameleon', home: ['t', 'g'] },
  pineapple: { name: 'Pineapple', home: ['g', '.'] },
  sloth: { name: 'Sloth', home: ['t', 'g'] },
  treehouse: { name: 'Tree house', home: ['t', 'g'], shape: ['#', '#'] },
  waterfall: { name: 'Waterfall', home: ['r', 'g'], shape: ['##', '##', '##'] },

  cactus: { name: 'Cactus', home: ['g', '.', 'r'] },
  camel: { name: 'Camel', home: ['g', '.'] },
  scorpion: { name: 'Scorpion', home: ['.', 'r', 'g'] },
  vulture: { name: 'Vulture', home: ['r', 'g'] },
  genielamp: { name: 'Magic lamp', home: ['g', '.'] },
  carpet: { name: 'Flying carpet', home: ['g', '.'] },
  tumbleweed: { name: 'Tumbleweed', home: ['g', '.'] },
  snakebasket: { name: 'Snake basket', home: ['g', '.'] },
  domedtower: { name: 'Domed tower', home: ['g', 'r'] },
  buggy: { name: 'Dune buggy', home: ['g', '.'] },
  sandworm: { name: 'Sandworm', home: ['g', '.'] },
  mummy: { name: 'Mummy', home: ['r', 'g'] },
  meerkat: { name: 'Meerkat', home: ['g', '.'] },
  armadillo: { name: 'Armadillo', home: ['g', 'r'] },
  caravan: { name: 'Caravan', home: ['g', '.'], shape: ['###'] },
  oasis: { name: 'Oasis', home: ['g', '.'], shape: ['##', '##'] },

  ghost: { name: 'Ghost', home: ['g', 't'] },
  gargoyle: { name: 'Gargoyle', home: ['g', 'r'] },
  bat: { name: 'Bat', home: ['t', 'r'] },
  crypt: { name: 'Crypt', home: ['g', 'r'] },
  witchhat: { name: 'Witch’s hat', home: ['g'] },
  broom: { name: 'Broomstick', home: ['g'] },
  spider: { name: 'Giant spider', home: ['t', 'g'] },
  crow: { name: 'Crow', home: ['g', 't'] },
  candles: { name: 'Candles', home: ['g', 'r'] },
  potions: { name: 'Potions', home: ['g'] },
  skeleton: { name: 'Skeleton', home: ['g', 'r'] },
  wolf: { name: 'Wolf', home: ['r', 't'] },
  organ: { name: 'Pipe organ', home: ['g'] },
  greenflame: { name: 'Green flame', home: ['t', 'g'] },
  zombiehand: { name: 'Zombie hand', home: ['g'] },
  hauntedhouse: { name: 'Haunted house', home: ['g', 't'], shape: ['###', '###'] },
  web: { name: 'Giant web', home: ['t', 'g'], shape: ['###'] },

  // </worlds:things>

  // props, placed by hand only: no home, so the generator never picks them (see ORDINARY)
  table: { name: 'Table', home: [] },
  chair: { name: 'Chair', home: [], points: true },
  footprints: { name: 'Footprints', home: [], points: true },
  headstone: { name: 'Headstone', home: [] },
  arrowsign: { name: 'Arrow sign', home: [], points: true },
};

/** Whether a kind is only ever placed by hand: it has no home, and no island is generated with one. */
export const byHand = (kind: LandmarkKind): boolean => THINGS[kind].home.length === 0;

/**
 * One thing on an island. `tint` is its paint, for the kinds that come in colours.
 * `west` is true if it points west (things that point are east otherwise). `hidden`
 * means the old chart doesn't show it: a player sees it only once they uncover it.
 */
/** `at` is when a player put the thing on their own island. One the island came with has none. */
/**
 * `at` is when a player put it there, and `until` when they moved it or took it away (see engine.ts, building).
 * `says` is what is written on it: a sign, a gravestone, a label. Anyone who taps it can read it, unless it is
 * `sealed`: then only a player who has uncovered the thing can, and until then nothing shows that it is written on.
 */
export type Landmark = { cell: number; kind: LandmarkKind; tint?: Tint; west?: boolean; hidden?: boolean; at?: number; until?: number; says?: string; sealed?: boolean };

/** A thing's plain name, with its colour where that is known: "Flag", "Red flag". */
export const nameOf = (mark: { kind: LandmarkKind; tint?: Tint }): string => {
  const name = THINGS[mark.kind].name;
  return mark.tint ? `${mark.tint[0]!.toUpperCase()}${mark.tint.slice(1)} ${name.toLowerCase()}` : name;
};

/** Whether a thing takes up more than one square. */
export const isBig = (kind: LandmarkKind): boolean => THINGS[kind].shape !== undefined;

/**
 * How a thing's shape lies about its own square. Its `cell` is in its bottom row: the
 * square nearest the middle that it stands on (the more westerly of two), where a
 * trunk, a gate or a peak is, so "due south of the volcano" means what it looks like.
 * `left` is how many squares of the shape are west of that one. `on` and `open` are
 * the squares it stands on and the ones it leaves open, as steps east and south.
 */
export type Span = { w: number; h: number; left: number; on: readonly (readonly [number, number])[]; open: readonly (readonly [number, number])[] };
const ONE: Span = { w: 1, h: 1, left: 0, on: [[0, 0]], open: [] };
const spans = new Map<LandmarkKind, Span>();
export const spanOf = (kind: LandmarkKind): Span => {
  const shape = THINGS[kind].shape;
  if (!shape) return ONE;
  const kept = spans.get(kind);
  if (kept) return kept;
  const h = shape.length;
  const w = shape[0]!.length;
  const bottom = shape[h - 1]!;
  let left = 0;
  let best = Infinity;
  for (let x = 0; x < w; x++) {
    const off = Math.abs(x - (w - 1) / 2);
    if (bottom[x] === '#' && off < best - 0.01) [left, best] = [x, off];
  }
  const on: [number, number][] = [];
  const open: [number, number][] = [];
  shape.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '#') on.push([x - left, y - (h - 1)]);
      else if (ch === 'o') open.push([x - left, y - (h - 1)]);
    })
  );
  const made: Span = { w, h, left, on, open };
  spans.set(kind, made);
  return made;
};

/** The squares a thing stands on. For most that is its own cell: see `spanOf` for the rest. */
export const footprint = (mark: { cell: number; kind: LandmarkKind }): number[] => spanOf(mark.kind).on.map(([dx, dy]) => mark.cell + dy * W + dx);
/** The squares a thing leaves open inside itself: free ground, kept clear of everything else. */
export const openIn = (mark: { cell: number; kind: LandmarkKind }): number[] => spanOf(mark.kind).open.map(([dx, dy]) => mark.cell + dy * W + dx);

/** Every square with something standing on it. */
export const standing = (landmarks: readonly { cell: number; kind: LandmarkKind }[]): Set<number> => new Set(landmarks.flatMap(footprint));

export type Site = {
  seed: number;
  name: string;
  /** CELLS characters, row by row from the north-west corner. */
  tiles: string;
  landmarks: Landmark[];
  /** The world it belongs to: what its ground, its water and its trees look like. */
  theme: Theme;
  /** Its still fresh water: every lake and pond, as the cells it covers. */
  pools: number[][];
  /** Its rivers, each as its cells in order from the spring to the mouth. */
  rivers: number[][];
};

export const xOf = (cell: number): number => cell % W;
export const yOf = (cell: number): number => Math.floor(cell / W);
export const cellAt = (x: number, y: number): number => y * W + x;
export const inGrid = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H;
export const isCell = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < CELLS;

/** Steps between two cells, moving north, south, east or west only. */
export const steps = (a: number, b: number): number => Math.abs(xOf(a) - xOf(b)) + Math.abs(yOf(a) - yOf(b));

export const isLand = (tiles: string, cell: number): boolean => tiles[cell] !== '~' && tiles[cell] !== undefined;

/** The dug cell and the eight around it. */
export const around = (cell: number): number[] => {
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = xOf(cell) + dx;
      const y = yOf(cell) + dy;
      if (inGrid(x, y)) out.push(cellAt(x, y));
    }
  }
  return out;
};

/** Every cell a player has uncovered, given the cells they have dug. */
export const uncovered = (dug: Iterable<number>): boolean[] => {
  const seen = Array.from({ length: CELLS }, () => false);
  for (const cell of dug) for (const c of around(cell)) seen[c] = true;
  return seen;
};

// ---- seeded randomness ----

/** mulberry32: small, fast, and the same in every engine (integer maths only). */
export const rng = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const hashText = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

export const pick = <T,>(rand: () => number, list: readonly T[]): T => list[Math.floor(rand() * list.length)]!;

// ---- generation ----

const FIRST = ['Gull', 'Mossy', 'Salt', 'Amber', 'Hollow', 'Thistle', 'Otter', 'Copper', 'Driftwood', 'Lantern', 'Wren', 'Bramble', 'Tide', 'Cinder', 'Heron', 'Juniper', 'Pebble', 'Kelp', 'Marrow', 'Sorrel'];
const LAST = ['Rock', 'Cay', 'Holm', 'Isle', 'Reach', 'Skerry', 'Key', 'Haven', 'Spit', 'Hook', 'Rest', 'Bank'];

/** Smooth noise: random values on a coarse grid, blended between. */
const noise = (rand: () => number, gw: number, gh: number): ((x: number, y: number) => number) => {
  const grid = Array.from({ length: (gw + 1) * (gh + 1) }, () => rand());
  const at = (gx: number, gy: number) => grid[gy * (gw + 1) + gx]!;
  return (x, y) => {
    const fx = (x / (W - 1)) * gw;
    const fy = (y / (H - 1)) * gh;
    const x0 = Math.min(gw - 1, Math.floor(fx));
    const y0 = Math.min(gh - 1, Math.floor(fy));
    const tx = fx - x0;
    const ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
    const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
    return top + (bottom - top) * sy;
  };
};

const NEIGHBOURS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

/** A piece of land this small, away from the rest, is left out. */
const ISLET_MIN = 4;

/**
 * No two days are the same kind of island. Three things change, each on its own beat,
 * so the same three only come round together after 210 days:
 *
 *   size    how much land there is, and so how many things stand on it
 *   shape   the outline: one round island, a crescent, a long one, an atoll round a
 *           lagoon, twins across a strait, or a scatter of islets
 *   theme   which world it belongs to: what mostly stands on it, and what its ground,
 *           its trees and its water look like (ten worlds: five ordinary, and frost,
 *           volcano, jungle, desert and haunted)
 *
 * `things` counts the ordinary things, one square each. `bigs` is how many things of
 * more than one square it has as well, where there is room for them.
 */
export const SIZES = {
  small: { land: [260, 340], things: 24, uncharted: 5, bigs: 3 },
  medium: { land: [420, 540], things: 34, uncharted: 8, bigs: 5 },
  large: { land: [600, 720], things: 42, uncharted: 10, bigs: 6 },
} as const;
/** Lakes, ponds and rivers are cut out of the land after it is measured, so an island may have this much less than its size says. */
export const WATER_ROOM = 60;
export type Size = keyof typeof SIZES;
export const SHAPES = ['round', 'crescent', 'long', 'atoll', 'twins', 'scattered'] as const;
export type Shape = (typeof SHAPES)[number];
export const THEMES = ['mixed', 'shore', 'farm', 'ruins', 'curios', 'frost', 'volcano', 'jungle', 'desert', 'haunted'] as const;
export type Theme = (typeof THEMES)[number];
export type Recipe = { size: Size; shape: Shape; theme: Theme; lake: boolean };

/** A week of sizes: never two big days or two small days running. */
const WEEK: readonly Size[] = ['medium', 'small', 'large', 'medium', 'small', 'medium', 'large'];

/** What kind of island a seed grows. Seeds that follow each other differ in all three. */
export const recipeOf = (seed: number): Recipe => {
  const shape = SHAPES[seed % SHAPES.length]!;
  const size = WEEK[seed % WEEK.length]!;
  // The sheet has no room for a scatter of big islands with water between them.
  const fits = size === 'large' && shape === 'scattered' ? 'medium' : size;
  // A lake needs land all round it: an island with room inland, that isn't already built round water.
  const lake = seed % 3 === 0 && shape !== 'atoll' && shape !== 'scattered';
  return { size: fits, shape, theme: THEMES[seed % THEMES.length]!, lake };
};

/** What stands only in each of the newer worlds: its one-square things, and its big ones. */
export const WORLD_THINGS: Partial<Record<Theme, readonly LandmarkKind[]>> = {
  // <worlds:favourites>
  frost: ['polarbear', 'walrus', 'sled', 'icehole', 'snowfort', 'reindeer', 'skates', 'iceswan', 'cocoa', 'skis', 'hotspring', 'yeti', 'cabin'],
  volcano: ['lavapool', 'obsidian', 'salamander', 'phoenix', 'hydrant', 'forge', 'golem', 'chimney', 'imp', 'ruby', 'thermometer', 'fireworks', 'marshmallow'],
  jungle: ['toucan', 'monkey', 'tiger', 'banana', 'bamboo', 'mask', 'canoe', 'rafflesia', 'frog', 'butterfly', 'chameleon', 'pineapple', 'sloth'],
  desert: ['cactus', 'camel', 'scorpion', 'vulture', 'genielamp', 'carpet', 'tumbleweed', 'snakebasket', 'domedtower', 'buggy', 'sandworm', 'mummy', 'meerkat', 'armadillo'],
  haunted: ['ghost', 'gargoyle', 'bat', 'crypt', 'witchhat', 'broom', 'spider', 'crow', 'candles', 'potions', 'skeleton', 'wolf', 'organ', 'greenflame', 'zombiehand'],
  // </worlds:favourites>
};
export const WORLD_BIGS: Partial<Record<Theme, readonly LandmarkKind[]>> = {
  // <worlds:bigs>
  frost: ['mammoth', 'icepalace'],
  volcano: ['sleepingdragon', 'causeway'],
  jungle: ['treehouse', 'waterfall'],
  desert: ['caravan', 'oasis'],
  haunted: ['hauntedhouse', 'web'],
  // </worlds:bigs>
};

/** The things a theme is mostly made of. `mixed` has no favourites. A newer world has its own things, and a few older ones that belong there. */
export const FAVOURITES: Record<Theme, readonly LandmarkKind[]> = {
  mixed: [],
  shore: [...LANDMARK_KINDS.slice(12, 27), 'lighthouse', 'wreck', 'anchor', 'palm', 'bottle', 'starfish', 'surfboard', 'deckchair', 'lobsterpot', 'wheel', 'lifering', 'crate', 'gull', 'seal', 'penguin', 'lantern', 'net', 'bucket', 'beachball', 'flamingo', 'coral', 'hammock', 'tiki', 'parrot', 'raft', 'lifeguard'],
  farm: [...LANDMARK_KINDS.slice(27, 42), 'windmill', 'well', 'sign', 'hut', 'cow', 'sheep', 'pig', 'hen', 'duck', 'goat', 'horse', 'cat', 'dog', 'rabbit', 'fox', 'owl', 'churn', 'wateringcan', 'bench', 'birdhouse', 'vane', 'corn', 'cabbages', 'swing', 'anvil', 'stall', 'ladder'],
  ruins: [...LANDMARK_KINDS.slice(42, 57), 'tower', 'stones', 'statue', 'urn', 'sarcophagus', 'altar', 'dolmen', 'swordstone', 'shield', 'catapult', 'brazier', 'dragonskull', 'runestone', 'hourglass', 'gong', 'ammonite', 'meteorite', 'geyser', 'cave', 'mine', 'idol', 'tablet', 'pawprint'],
  curios: [...LANDMARK_KINDS.slice(57, 72), 'jukebox', 'television', 'fridge', 'trafficlight', 'vending', 'arcade', 'typewriter', 'key', 'dice', 'rook', 'tophat', 'bed', 'mirror', 'carousel', 'globe', 'gumball', 'lavalamp', 'magnet', 'duckie', 'cake', 'gift', 'easel', 'drum', 'harp'],
  frost: [...(WORLD_THINGS.frost ?? []), 'snowman', 'penguin', 'seal', 'lantern', 'camp', 'hut', 'crystal', 'bell', 'stump', 'sign', 'owl', 'fox', 'rabbit'],
  volcano: [...(WORLD_THINGS.volcano ?? []), 'geyser', 'meteorite', 'cave', 'mine', 'brazier', 'anvil', 'crystal', 'dragonskull', 'deadtree', 'skull', 'cauldron', 'camp', 'lavalamp'],
  jungle: [...(WORLD_THINGS.jungle ?? []), 'parrot', 'totem', 'idol', 'hut', 'hammock', 'drum', 'tiki', 'moai', 'raft', 'palm', 'ring', 'tablet'],
  desert: [...(WORLD_THINGS.desert ?? []), 'pyramid', 'obelisk', 'urn', 'sarcophagus', 'sundial', 'well', 'tent', 'palm', 'skull', 'columns', 'arch', 'hourglass', 'cart', 'tablet'],
  haunted: [...(WORLD_THINGS.haunted ?? []), 'graves', 'cauldron', 'deadtree', 'scarecrow', 'pumpkin', 'dragonskull', 'skull', 'tower', 'owl', 'cat', 'throne', 'well', 'lamp', 'mirror', 'clock', 'door', 'bell'],
};

const BIG = LANDMARK_KINDS.filter(isBig);
/** The big things a theme's island is likely to have. */
export const BIGS_OF: Record<Theme, readonly LandmarkKind[]> = {
  mixed: BIG,
  shore: ['galleon', 'dino', 'whale', 'croc', 'longship', 'tortoise', 'boardwalk', 'tracks', 'snake'],
  farm: ['oak', 'barn', 'greenhouse', 'keep', 'rainbow', 'maze', 'beanstalk', 'avenue', 'log', 'tractor', 'caterpillar'],
  ruins: ['keep', 'dino', 'volcano', 'sphinx', 'temple', 'pagoda', 'crater', 'wall', 'henge', 'greatpyramid', 'aqueduct', 'tracks', 'snake'],
  curios: ['volcano', 'ferris', 'bigtop', 'lander', 'dragon', 'bus', 'plane', 'elephant', 'giraffe', 'airship', 'chessboard', 'coaster', 'igloo', 'mast', 'bouncy'],
  frost: [...(WORLD_BIGS.frost ?? []), 'igloo', 'whale', 'longship', 'mast'],
  volcano: [...(WORLD_BIGS.volcano ?? []), 'volcano', 'crater', 'tracks', 'wall'],
  jungle: [...(WORLD_BIGS.jungle ?? []), 'snake', 'croc', 'temple', 'tortoise', 'elephant', 'log'],
  desert: [...(WORLD_BIGS.desert ?? []), 'sphinx', 'greatpyramid', 'tracks', 'aqueduct', 'snake'],
  haunted: [...(WORLD_BIGS.haunted ?? []), 'keep', 'wall', 'henge', 'dino', 'maze'],
};

/**
 * A theme's ground: how readily it turns to rock, to woods, and to sand away from the
 * shore; how much of its grass is in flower; how high the land must be to count as high
 * ground; and how many ploughed fields it has.
 */
const GROUND: Record<Theme, { rock: number; woods: number; sand: number; bloom: number; high: number; fields: number }> = {
  mixed: { rock: 0.64, woods: 0.58, sand: 0, bloom: 0.66, high: 0.74, fields: 1 },
  shore: { rock: 0.78, woods: 0.72, sand: 0.5, bloom: 0.72, high: 0.86, fields: 0 },
  farm: { rock: 0.85, woods: 0.68, sand: 0, bloom: 0.62, high: 0.9, fields: 4 },
  ruins: { rock: 0.5, woods: 0.64, sand: 0.2, bloom: 0.78, high: 0.62, fields: 0 },
  curios: { rock: 0.66, woods: 0.48, sand: 0, bloom: 0.5, high: 0.76, fields: 1 },
  frost: { rock: 0.6, woods: 0.6, sand: 0, bloom: 0.74, high: 0.7, fields: 0 },
  volcano: { rock: 0.45, woods: 0.7, sand: 0.15, bloom: 0.7, high: 0.58, fields: 1 },
  jungle: { rock: 0.8, woods: 0.42, sand: 0, bloom: 0.6, high: 0.84, fields: 2 },
  desert: { rock: 0.55, woods: 0.78, sand: 0.3, bloom: 0.8, high: 0.68, fields: 1 },
  haunted: { rock: 0.6, woods: 0.5, sand: 0.1, bloom: 0.7, high: 0.74, fields: 2 },
};

/** The sheet is this many times the size the outlines were first drawn for. */
const K = (W - RING * 2) / 18;
/** The sheet is taller than it is wide, and so are the islands. */
const TALL = (W - RING * 2) / (H - RING * 2);

/**
 * How strongly each cell wants to be land, for a shape: 1 at the heart of the island,
 * falling to 0 at its natural edge and below it out at sea. Distances are in cells, and
 * `r` is the radius of a round island with the land asked for.
 */
const outline = (rand: () => number, shape: Shape, r: number): ((x: number, y: number) => number) => {
  const cx = (W - 1) / 2;
  const cy = (H - 1) / 2;
  const far = (x: number, y: number, ox: number, oy: number): number => Math.hypot(x - cx - ox, (y - cy - oy) * TALL);
  const turn = rand() * Math.PI * 2;
  if (shape === 'crescent') {
    const bx = Math.cos(turn) * r * 0.8;
    const by = (Math.sin(turn) * r * 0.8) / TALL;
    // A moon: inside one circle and outside another that overlaps it.
    const outer = Math.min(r * 1.4, 9.5 * K);
    return (x, y) => Math.min(1 - far(x, y, -bx * 0.2, -by * 0.2) / outer, (far(x, y, bx, by) / (outer * 0.72) - 1) * 1.5);
  }
  if (shape === 'long') {
    // Mostly north to south, leaning either way.
    const lean = (rand() - 0.5) * 1.1;
    return (x, y) => {
      const dx = x - cx;
      const dy = (y - cy) * TALL;
      const along = dx * Math.sin(lean) + dy * Math.cos(lean);
      const across = dx * Math.cos(lean) - dy * Math.sin(lean);
      return 1 - Math.hypot(along / (r * 1.75), across / (r * 0.6));
    };
  }
  if (shape === 'atoll') {
    const ring = r * 1.02;
    const gx = Math.cos(turn) * ring;
    const gy = (Math.sin(turn) * ring) / TALL;
    // A band of land round a lagoon, with one way in from the sea.
    return (x, y) => 1 - Math.abs(far(x, y, 0, 0) - ring) / (ring * 0.5) - 1.4 * Math.max(0, 1 - far(x, y, gx, gy) / (2.6 * K));
  }
  if (shape === 'twins') {
    // Two islands, one a little bigger, with open water between them.
    const tilt = Math.PI / 2 + (rand() - 0.5) * 1.2;
    const ax = Math.cos(tilt);
    const ay = Math.sin(tilt);
    const gap = r * 0.78;
    const big = r * 0.86;
    const little = r * 0.7;
    return (x, y) => {
      const one = 1 - far(x, y, ax * gap, (ay * gap) / TALL) / big;
      const two = 1 - far(x, y, -ax * gap * 1.05, (-ay * gap * 1.05) / TALL) / little;
      const strait = Math.abs((x - cx) * ax + (y - cy) * TALL * ay - gap * 0.08);
      return Math.max(one, two) - 1.6 * Math.max(0, 1 - strait / (1.3 * K));
    };
  }
  if (shape === 'scattered') {
    const count = r < 7.5 * K ? 3 : 4;
    const reach = Math.min(r, 7.2 * K);
    const isles = Array.from({ length: count }, (_, i) => {
      const a = turn + (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.5;
      // Kept inside the sheet, however much land there is to share out.
      const out = reach * (0.85 + rand() * 0.2);
      return { ox: Math.cos(a) * out, oy: (Math.sin(a) * out) / TALL, r: reach * (0.5 + rand() * 0.14) };
    });
    return (x, y) => Math.max(...isles.map((i) => 1 - far(x, y, i.ox, i.oy) / i.r));
  }
  return (x, y) => 1 - far(x, y, 0, 0) / r;
};

/** Whether the pieces of land (biggest first, as shares of all the land) make the shape asked for. */
const shaped = (shape: Shape, shares: readonly number[]): boolean => {
  if (shape === 'twins') return shares.length >= 2 && shares[1]! >= 0.25;
  if (shape === 'scattered') return shares.length >= 3 && shares[2]! >= 0.1;
  // One island: islets are a detail, not half the land.
  return shares[0]! >= 0.85;
};

export const shuffled = <T,>(rand: () => number, list: readonly T[]): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};

const neighbours = (c: number): number[] => {
  const out: number[] = [];
  for (const [dx, dy] of NEIGHBOURS) if (inGrid(xOf(c) + dx, yOf(c) + dy)) out.push(cellAt(xOf(c) + dx, yOf(c) + dy));
  return out;
};

/** Steps from every cell of land to the nearest water, going over land only. Water is 0. */
const toWater = (land: readonly boolean[]): number[] => {
  const dist = land.map((is) => (is ? Infinity : 0));
  const queue = dist.flatMap((d, c) => (d === 0 ? [c] : []));
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i]!;
    for (const n of neighbours(c)) {
      if (dist[n] === Infinity) {
        dist[n] = dist[c]! + 1;
        queue.push(n);
      }
    }
  }
  return dist;
};

/**
 * Cuts fresh water into the land: perhaps a lake, a pond or two, and rivers that rise
 * inland and wind down to the sea. Returns the cells it turned to water, and each river
 * from its spring to its mouth. Null if a lake was asked for and there is nowhere for it.
 */
const wet = (rand: () => number, land: boolean[], recipe: Recipe): { fresh: Set<number>; pools: number[][]; rivers: number[][] } | null => {
  const fresh = new Set<number>();
  const pools: number[][] = [];
  const flood = (cells: readonly number[]) => {
    for (const c of cells) {
      land[c] = false;
      fresh.add(c);
    }
  };
  /** A blob of water grown a cell at a time from `heart`, so it is one piece. */
  const pool = (heart: number, size: number, rx: number, ry: number): number[] => {
    const near = shuffled(
      rand,
      land.flatMap((is, c) => (is && c !== heart && Math.abs(xOf(c) - xOf(heart)) <= rx && Math.abs(yOf(c) - yOf(heart)) <= ry ? [c] : []))
    );
    const water = [heart];
    for (const c of [...near, ...near, ...near]) {
      if (water.length >= size) break;
      if (!water.includes(c) && water.some((w) => steps(w, c) === 1)) water.push(c);
    }
    return water;
  };
  if (recipe.lake) {
    const inland = toWater(land);
    const hearts = inland.flatMap((d, c) => (d >= 5 && d !== Infinity ? [c] : []));
    if (hearts.length === 0) return null;
    const water = pool(pick(rand, hearts), recipe.size === 'small' ? 10 : 14 + Math.floor(rand() * 7), 3, 2);
    if (water.length < 8) return null;
    flood(water);
    pools.push(water);
  }
  const ponds = Math.floor(rand() * (recipe.size === 'small' ? 2 : 3));
  for (let n = 0; n < ponds; n++) {
    const inland = toWater(land);
    const hearts = inland.flatMap((d, c) => (d >= 3 && d !== Infinity ? [c] : []));
    if (hearts.length === 0) break;
    const pond = pool(pick(rand, hearts), 1 + Math.floor(rand() * 3), 1, 1);
    flood(pond);
    pools.push(pond);
  }
  const rivers: number[][] = [];
  const wanted = recipe.size === 'small' ? (rand() < 0.5 ? 1 : 0) : recipe.size === 'medium' ? 1 : rand() < 0.5 ? 2 : 1;
  for (let n = 0; n < wanted; n++) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const dist = toWater(land);
      const deep = Math.max(...dist.filter((d) => d !== Infinity));
      if (deep < 4) break;
      const springs = dist.flatMap((d, c) => (d !== Infinity && d >= Math.max(4, deep - 2) ? [c] : []));
      const path = [pick(rand, springs)];
      let heading: number | null = null;
      // Downhill is toward the sea. It may run level for a while, which is what makes it wind.
      for (let level = 0; path.length < 60; ) {
        const cur = path[path.length - 1]!;
        if (dist[cur] === 1) break;
        const ways = neighbours(cur).filter((c) => land[c] && !path.includes(c) && dist[c]! <= dist[cur]! && (dist[c]! < dist[cur]! || level < 7) && neighbours(c).every((o) => o === cur || !path.includes(o)));
        if (ways.length === 0) break;
        const straight = ways.find((c) => c - cur === heading);
        const next: number = straight !== undefined && rand() < 0.55 ? straight : pick(rand, ways);
        if (dist[next] === dist[cur]) level++;
        heading = next - cur;
        path.push(next);
      }
      // It has to reach water, and be long enough to be a river.
      if (dist[path[path.length - 1]!] !== 1 || path.length < 5) continue;
      flood(path);
      rivers.push(path);
      break;
    }
  }
  return { fresh, pools, rivers };
};

type Ground = { tiles: Tile[]; bridges: number[]; pools: number[][]; rivers: number[][] };

const tryTiles = (rand: () => number, recipe: Recipe): Ground | null => {
  const height = noise(rand, 8, 8);
  const detail = noise(rand, 15, 17);
  const cover = noise(rand, 9, 9);
  const bloom = noise(rand, 8, 9);
  const [least, most] = SIZES[recipe.size].land;
  const want = Math.min(most, least + Math.floor(rand() * (most - least + 1)));
  const want_r = Math.sqrt(want / Math.PI / TALL);
  const shape = outline(rand, recipe.shape, want_r);
  // A round island is as ragged as its ground. The others keep to their outline.
  const rough = recipe.shape === 'round' ? 1 : 0.55;
  const score: number[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const ring = x < RING || y < RING || x >= W - RING || y >= H - RING;
      const nx = (x - (W - 1) / 2) / ((W - 1) / 2 - RING);
      const ny = (y - (H - 1) / 2) / ((H - 1) / 2 - RING);
      // Close to the ring the land gives out, so the coast curves away instead of being cut off straight.
      const brink = Math.max(0, Math.hypot(Math.max(0, Math.abs(nx) - 0.55), Math.max(0, Math.abs(ny) - 0.55)) - 0.22) * 6;
      score.push(ring ? -Infinity : shape(x, y) + rough * (height(x, y) * 0.6 + detail(x, y) * 0.3) - brink);
    }
  }
  // The cells that most want to be land, as many as the size asks for.
  const cut = [...score].sort((a, b) => b - a)[want - 1]!;
  const land = score.map((s) => s >= cut && s > -Infinity);
  const sea = land.map((is) => !is);
  const water = wet(rand, land, recipe);
  if (!water) return null;

  // Pieces of land. Specks are dropped. The rest have to make the shape.
  const group = Array.from({ length: CELLS }, () => -1);
  const sizes = new Map<number, number>();
  for (let start = 0; start < CELLS; start++) {
    if (!land[start] || group[start] !== -1) continue;
    const queue = [start];
    group[start] = start;
    for (let i = 0; i < queue.length; i++) {
      for (const n of neighbours(queue[i]!)) {
        if (land[n] && group[n] === -1) {
          group[n] = start;
          queue.push(n);
        }
      }
    }
    sizes.set(start, queue.length);
  }
  const kept = (c: number): boolean => group[c] !== -1 && sizes.get(group[c]!)! >= ISLET_MIN;
  const pieces = [...sizes.values()].filter((n) => n >= ISLET_MIN).sort((a, b) => b - a);
  const total = pieces.reduce((sum, n) => sum + n, 0);
  if (total < least - WATER_ROOM || total > most || !shaped(recipe.shape, pieces.map((n) => n / total))) return null;
  // An atoll has water in the middle.
  if (recipe.shape === 'atoll' && kept(cellAt(Math.floor(W / 2), Math.floor(H / 2)))) return null;

  const ground = GROUND[recipe.theme];
  const tiles: Tile[] = [];
  for (let c = 0; c < CELLS; c++) {
    if (!kept(c)) {
      tiles.push('~');
      continue;
    }
    const beside = neighbours(c).filter((n) => !kept(n));
    const h = height(xOf(c), yOf(c));
    const v = cover(xOf(c), yOf(c));
    const d = detail(xOf(c), yOf(c));
    // The sea leaves a beach. A river, a pond or a lake leaves a marsh.
    if (beside.some((n) => sea[n])) tiles.push(rand() < 0.8 ? '.' : 'g');
    else if (beside.some((n) => water.fresh.has(n))) tiles.push(rand() < 0.7 ? 'm' : 'g');
    else if (h > ground.high && d > 0.42) tiles.push('h');
    else if (h > ground.rock && d > 0.5) tiles.push('r');
    else if (v > ground.woods) tiles.push('t');
    else if (v < ground.sand) tiles.push('.');
    else if (bloom(xOf(c), yOf(c)) > ground.bloom) tiles.push('f');
    else tiles.push('g');
  }
  // Ploughed fields: a few neat oblongs on open grass.
  for (let n = 0; n < ground.fields; n++) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const w = 3 + Math.floor(rand() * 3);
      const h = 2 + Math.floor(rand() * 3);
      const x0 = RING + Math.floor(rand() * (W - RING * 2 - w));
      const y0 = RING + Math.floor(rand() * (H - RING * 2 - h));
      const plot: number[] = [];
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) plot.push(cellAt(x, y));
      if (!plot.every((c) => tiles[c] === 'g' || tiles[c] === 'f')) continue;
      for (const c of plot) tiles[c] = 'c';
      break;
    }
  }
  // A bridge where a river runs north to south with a bank on either side.
  const bridges: number[] = [];
  for (const river of water.rivers) {
    const spans = river.filter((c, i) => {
      if (i < 2 || i > river.length - 3) return false;
      const [x, y] = [xOf(c), yOf(c)];
      return river[i - 1] !== undefined && Math.abs(river[i - 1]! - c) === W && Math.abs(river[i + 1]! - c) === W && tiles[cellAt(x - 1, y)] !== '~' && tiles[cellAt(x + 1, y)] !== '~';
    });
    if (spans.length > 0) bridges.push(spans[Math.floor(spans.length / 2)]!);
  }
  return { tiles, bridges, pools: water.pools, rivers: water.rivers };
};

const TINTED = LANDMARK_KINDS.filter((k) => THINGS[k].tints);
const ORDINARY = LANDMARK_KINDS.filter((k) => !isBig(k) && k !== 'bridge' && !byHand(k));
/** Two of a kind stand at least this far apart, so "the red one" is a walk from "the blue one". */
const SET_GAP = 6;
/** How much of what stands on a themed island is the theme's own. The rest is anything at all. */
const THEMED = 0.6;

/**
 * What stands on one island, in the order it is placed.
 *
 * One kind that comes in colours is there two to four times over, each in a different
 * paint. Under the fog they look alike, so telling which is the red one takes
 * uncovering them. Everything else is there once: mostly the theme's own things, and
 * the last few are the ones the old chart leaves out.
 */
const choose = (rand: () => number, recipe: Recipe): Omit<Landmark, 'cell'>[] => {
  const { things, uncharted } = SIZES[recipe.size];
  const set = pick(rand, TINTED);
  const size = 2 + Math.floor(rand() * 3);
  const paints = shuffled(rand, PAINTS);
  const others = things - size;
  const favourites = shuffled(
    rand,
    FAVOURITES[recipe.theme].filter((k) => k !== set)
  ).slice(0, Math.round(others * THEMED));
  const filler = shuffled(
    rand,
    ORDINARY.filter((k) => k !== set && !favourites.includes(k))
  ).slice(0, others - favourites.length);
  const rest = shuffled(rand, [...favourites, ...filler]);
  const out: Omit<Landmark, 'cell'>[] = [];
  for (let i = 0; i < size; i++) out.push({ kind: set, tint: paints[i]! });
  rest.forEach((kind, i) => {
    const thing: Omit<Landmark, 'cell'> = { kind };
    if (THINGS[kind].tints) thing.tint = pick(rand, PAINTS);
    if (THINGS[kind].points && rand() < 0.5) thing.west = true;
    if (i >= rest.length - uncharted) thing.hidden = true;
    out.push(thing);
  });
  return out;
};

/** The big things for one island: mostly the theme's own, and no two of the same shape while there are other shapes to be had. */
const chooseBigs = (rand: () => number, recipe: Recipe): LandmarkKind[] => {
  const count = SIZES[recipe.size].bigs;
  const own = shuffled(rand, BIGS_OF[recipe.theme]);
  const any = shuffled(
    rand,
    BIG.filter((k) => !own.includes(k))
  );
  const themed = Math.round(count * 0.7);
  const pool = [...own.slice(0, themed), ...any, ...own.slice(themed)];
  const out: LandmarkKind[] = [];
  const shapes = new Set<string>();
  for (const kind of pool) {
    const key = THINGS[kind].shape!.join('/');
    if (out.length >= count || shapes.has(key)) continue;
    shapes.add(key);
    out.push(kind);
  }
  return out;
};

const placeLandmarks = (rand: () => number, ground: Ground, recipe: Recipe): Landmark[] | null => {
  const { tiles } = ground;
  const isGround = (c: number): boolean => tiles[c] !== undefined && tiles[c] !== '~';
  const land = Array.from({ length: CELLS }, (_, c) => c).filter(isGround);
  const placed: Landmark[] = [];
  // The big things first, while there is room: each wholly on land, clear of the others.
  const blocked: number[] = [];
  for (const kind of chooseBigs(rand, recipe)) {
    const span = spanOf(kind);
    const home = THINGS[kind].home;
    const fits = (c: number): boolean => {
      // Its squares are all on the sheet in one piece (a row never runs off one edge and on at the other).
      const x0 = xOf(c) - span.left;
      if (x0 < 0 || x0 + span.w > W || yOf(c) - span.h + 1 < 0) return false;
      const on = [...footprint({ cell: c, kind }), ...openIn({ cell: c, kind })];
      return on.every(isGround) && on.every((f) => blocked.every((b) => steps(b, f) >= 3));
    };
    const spots = shuffled(rand, land);
    const cell = spots.find((c) => home.includes(groundLike(tiles[c])) && fits(c)) ?? spots.find(fits);
    // Where there is no room for it, the island goes without.
    if (cell === undefined) continue;
    placed.push({ cell, kind });
    blocked.push(...footprint({ cell, kind }), ...openIn({ cell, kind }));
  }
  if (placed.length === 0 && recipe.size !== 'small') return null;
  for (const thing of choose(rand, recipe)) {
    const spots = shuffled(rand, land);
    const home = THINGS[thing.kind].home;
    const free = (c: number, gap: number) => blocked.every((b) => steps(b, c) >= 2) && placed.every((p) => steps(p.cell, c) >= (p.kind === thing.kind ? SET_GAP : gap));
    const cell =
      spots.find((c) => home.includes(groundLike(tiles[c])) && free(c, 4)) ??
      spots.find((c) => home.includes(groundLike(tiles[c])) && free(c, 3)) ??
      spots.find((c) => free(c, 3)) ??
      spots.find((c) => free(c, 2));
    if (cell === undefined) return null;
    placed.push({ cell, ...thing });
  }
  for (const cell of ground.bridges) placed.push({ cell, kind: 'bridge' });
  // The first in the list is something the chart shows, standing on the shore: a place to start counting from.
  const start = placed.findIndex((p) => !p.hidden && tiles[p.cell] === '.' && !isBig(p.kind));
  if (start > 0) placed.unshift(...placed.splice(start, 1));
  return placed;
};

export const generateSite = (seed: number): Site => {
  const asked = recipeOf(seed);
  // A shape that won't come out for this seed is given up for a round island, so there is always an island.
  for (const recipe of [asked, { ...asked, shape: 'round', lake: false } satisfies Recipe]) {
    for (let attempt = 0; attempt < 600; attempt++) {
      const rand = rng(seed + attempt * 7919);
      const ground = tryTiles(rand, recipe);
      if (!ground) continue;
      const landmarks = placeLandmarks(rand, ground, recipe);
      if (!landmarks) continue;
      const names = rng(seed);
      return { seed, name: `${pick(names, FIRST)} ${pick(names, LAST)}`, tiles: ground.tiles.join(''), landmarks, theme: recipe.theme, pools: ground.pools, rivers: ground.rivers };
    }
  }
  throw new Error(`No island for seed ${seed}`);
};

/**
 * An island for a date, for the demo and the tests. A live community's islands don't
 * come from the date, or anyone could draw them: see `seedOf` in engine.ts.
 */
export const seedForDay = (day: string): number => hashText(`undercache:${day}`);
