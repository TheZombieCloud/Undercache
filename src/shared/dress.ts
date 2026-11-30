// Islands of the bank that are dressed as one of the newer worlds (frost, volcano, jungle, desert, haunted).
//
// An island keeps its land, its water and where everything stands, so its riddles still hold. What changes
// is its world (the colours of its ground and water, its trees) and the things no riddle speaks of:
//   theme   the world it belongs to
//   swaps   the thing standing on this cell becomes this kind (same square, same shape)
//   adds    a big thing of the world, put where there was room for it
//
// The bank keeps every island as it was grown, and the dress is put on when the island is read, so
// a dress can be changed or taken off without touching the island. The entries are written by
// scripts/riddles/dress.mjs, which checks that every riddle still lands on its square.

import type { Landmark, LandmarkKind, Theme } from './site.ts';

export type Dress = { theme: Theme; swaps: Readonly<Record<number, LandmarkKind>>; adds: readonly { cell: number; kind: LandmarkKind }[] };

/** By the island's seed. */
export const DRESS: Readonly<Record<number, Dress>> = {
  4101: { theme: 'jungle', swaps: { 154: 'banana', 234: 'mask', 280: 'canoe', 329: 'toucan', 334: 'frog', 443: 'pineapple', 874: 'chameleon', 994: 'bamboo', 1017: 'tiger', 1121: 'butterfly', 1179: 'rafflesia', 1243: 'sloth', 1247: 'monkey' }, adds: [{ cell: 729, kind: 'treehouse' }, { cell: 655, kind: 'waterfall' }] },
  4103: { theme: 'desert', swaps: { 262: 'genielamp', 266: 'tumbleweed', 305: 'buggy', 411: 'domedtower', 443: 'carpet', 550: 'oasis', 708: 'camel', 713: 'vulture', 782: 'cactus', 875: 'meerkat', 894: 'snakebasket', 981: 'mummy', 1051: 'armadillo', 1143: 'sandworm' }, adds: [{ cell: 370, kind: 'caravan' }] },
  4105: { theme: 'frost', swaps: { 280: 'polarbear', 425: 'skis', 457: 'mammoth', 598: 'icehole', 749: 'snowfort', 806: 'reindeer', 834: 'cocoa', 856: 'walrus', 943: 'sled', 954: 'cabin', 1161: 'iceswan', 1172: 'skates', 1203: 'yeti', 1211: 'hotspring' }, adds: [{ cell: 981, kind: 'icepalace' }] },
  4110: { theme: 'desert', swaps: { 343: 'camel', 417: 'snakebasket', 456: 'cactus', 483: 'sandworm', 658: 'carpet', 704: 'armadillo', 746: 'mummy', 805: 'domedtower', 848: 'genielamp', 875: 'vulture', 879: 'buggy', 889: 'tumbleweed', 985: 'meerkat', 1018: 'scorpion' }, adds: [{ cell: 671, kind: 'caravan' }, { cell: 917, kind: 'oasis' }] },
  4113: { theme: 'haunted', swaps: { 302: 'crypt', 376: 'broom', 443: 'ghost', 516: 'gargoyle', 834: 'witchhat', 855: 'organ', 909: 'zombiehand', 997: 'hauntedhouse', 1016: 'crow', 1022: 'skeleton', 1036: 'spider', 1066: 'bat', 1096: 'wolf', 1129: 'potions', 1136: 'candles', 1205: 'greenflame' }, adds: [{ cell: 837, kind: 'web' }] },
  4114: { theme: 'jungle', swaps: { 242: 'banana', 262: 'monkey', 339: 'butterfly', 414: 'pineapple', 514: 'tiger', 568: 'rafflesia', 906: 'bamboo', 923: 'sloth', 949: 'frog', 1072: 'canoe', 1097: 'mask', 1159: 'toucan', 1237: 'chameleon' }, adds: [{ cell: 908, kind: 'treehouse' }, { cell: 989, kind: 'waterfall' }] },
  4116: { theme: 'volcano', swaps: { 297: 'salamander', 301: 'fireworks', 305: 'forge', 368: 'imp', 408: 'obsidian', 483: 'golem', 548: 'causeway', 604: 'lavapool', 763: 'lavalamp', 767: 'ruby', 817: 'crystal', 841: 'phoenix', 848: 'deadtree', 910: 'geyser', 915: 'thermometer', 921: 'brazier', 996: 'marshmallow', 1133: 'hydrant', 1171: 'chimney' }, adds: [{ cell: 411, kind: 'sleepingdragon' }] },
  4118: { theme: 'haunted', swaps: { 194: 'witchhat', 277: 'crow', 386: 'candles', 419: 'crypt', 512: 'spider', 593: 'broom', 622: 'potions', 656: 'zombiehand', 729: 'skeleton', 749: 'wolf', 922: 'greenflame', 944: 'gargoyle', 953: 'organ', 1071: 'bat', 1178: 'ghost' }, adds: [{ cell: 227, kind: 'hauntedhouse' }, { cell: 1130, kind: 'web' }] },
  4122: { theme: 'frost', swaps: { 192: 'walrus', 259: 'hotspring', 352: 'polarbear', 378: 'cocoa', 402: 'reindeer', 515: 'yeti', 554: 'skis', 814: 'snowfort', 842: 'sled', 977: 'icehole', 1122: 'iceswan', 1206: 'skates', 1210: 'cabin', 1233: 'mammoth' }, adds: [{ cell: 585, kind: 'icepalace' }] },
  4123: { theme: 'volcano', swaps: { 271: 'golem', 279: 'lavapool', 299: 'ruby', 423: 'forge', 482: 'chimney', 486: 'fireworks', 619: 'thermometer', 674: 'imp', 713: 'marshmallow', 888: 'phoenix', 959: 'obsidian', 998: 'salamander', 1073: 'hydrant' }, adds: [{ cell: 664, kind: 'sleepingdragon' }, { cell: 403, kind: 'causeway' }] },
  4125: { theme: 'jungle', swaps: { 154: 'pineapple', 224: 'tiger', 449: 'frog', 533: 'monkey', 566: 'rafflesia', 586: 'toucan', 887: 'butterfly', 904: 'mask', 914: 'chameleon', 953: 'banana', 1036: 'sloth', 1138: 'canoe', 1193: 'bamboo' }, adds: [{ cell: 493, kind: 'treehouse' }, { cell: 678, kind: 'waterfall' }] },
  4128: { theme: 'desert', swaps: { 271: 'camel', 352: 'vulture', 373: 'scorpion', 547: 'cactus', 559: 'snakebasket', 732: 'buggy', 746: 'oasis', 799: 'genielamp', 853: 'armadillo', 873: 'mummy', 1025: 'tumbleweed', 1052: 'meerkat', 1072: 'carpet', 1132: 'domedtower', 1142: 'sandworm' }, adds: [{ cell: 991, kind: 'caravan' }] },
  4132: { theme: 'frost', swaps: { 160: 'skis', 242: 'yeti', 336: 'hotspring', 377: 'mammoth', 587: 'polarbear', 639: 'reindeer', 709: 'sled', 748: 'snowfort', 941: 'cabin', 1066: 'walrus', 1095: 'icehole', 1109: 'iceswan', 1128: 'skates', 1279: 'cocoa' }, adds: [{ cell: 313, kind: 'icepalace' }] },
};

/** An island's world and things with its dress on, if it has one. */
export const dressed = (island: { seed: number; theme: Theme; landmarks: readonly Landmark[] }): { theme: Theme; landmarks: Landmark[] } => {
  const dress = DRESS[island.seed];
  if (!dress) return { theme: island.theme, landmarks: island.landmarks.map((l) => ({ ...l })) };
  const landmarks = island.landmarks.map((l): Landmark => {
    const kind = dress.swaps[l.cell];
    if (!kind) return { ...l };
    // A thing that pointed west has given way to one that doesn't point.
    const mark: Landmark = { cell: l.cell, kind };
    if (l.tint) mark.tint = l.tint;
    if (l.hidden) mark.hidden = true;
    return mark;
  });
  for (const add of dress.adds) landmarks.push({ cell: add.cell, kind: add.kind });
  return { theme: dress.theme, landmarks };
};
