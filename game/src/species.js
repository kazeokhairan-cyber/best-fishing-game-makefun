// Dawnwater Ledger data: the fish of the lake, the three fishing spots, and the tackle shop.
// Every species is invented for this lake and drawn from its shape numbers in render.js:
// body depth, tail fork, snout, fin size, colours and pattern make each one read at a glance.
// spots[] lists where it lives, hours[] when it feeds (dawn / day / dusk), and the fight
// numbers (strength, stamina, runs) decide how hard it pulls once hooked.

export const SPECIES = [
  { id: 'minnow', name: 'Sunscale Minnow', rarity: 'Common', kg: [0.05, 0.22], cm: [9, 16], coinsPerKg: 60,
    strength: 0.25, stamina: 0.5, runs: 0.2, spots: ['reed', 'lily'], hours: ['dawn', 'day', 'dusk'], weight: 30,
    shape: { depth: 0.34, tail: 0.55, snout: 0.5, fin: 0.5 }, pattern: 'plain',
    colors: { back: '#c98f2e', side: '#f2c94c', belly: '#fdf0c0', fin: '#e8a93d' },
    note: 'A thumb of sunrise. The lake pays small, but it pays often.' },
  { id: 'darter', name: 'Reed Darter', rarity: 'Common', kg: [0.12, 0.45], cm: [14, 24], coinsPerKg: 80,
    strength: 0.35, stamina: 0.6, runs: 0.55, spots: ['reed'], hours: ['dawn', 'day'], weight: 24,
    shape: { depth: 0.26, tail: 0.8, snout: 0.85, fin: 0.45 }, pattern: 'stripes',
    colors: { back: '#3e7d4e', side: '#79b657', belly: '#e6f2c8', fin: '#4c9950' },
    note: 'Lives between the reed stems and bolts sideways when hooked.' },
  { id: 'copperfin', name: 'Copperfin', rarity: 'Common', kg: [0.3, 1.1], cm: [20, 34], coinsPerKg: 95,
    strength: 0.45, stamina: 0.8, runs: 0.35, spots: ['reed', 'lily', 'deep'], hours: ['day', 'dusk'], weight: 22,
    shape: { depth: 0.46, tail: 0.6, snout: 0.45, fin: 0.7 }, pattern: 'scales',
    colors: { back: '#8a4b22', side: '#c97b3f', belly: '#f6d9ae', fin: '#a85a28' },
    note: 'Heavy for its size, like a purse of warm coins.' },
  { id: 'glider', name: 'Lily Glider', rarity: 'Uncommon', kg: [0.25, 0.9], cm: [22, 38], coinsPerKg: 150,
    strength: 0.5, stamina: 0.7, runs: 0.7, spots: ['lily'], hours: ['dawn', 'dusk'], weight: 15,
    shape: { depth: 0.3, tail: 0.95, snout: 0.6, fin: 1.15 }, pattern: 'spots',
    colors: { back: '#2e6f7e', side: '#57b8b2', belly: '#dcf6ee', fin: '#7fd8cf' },
    note: 'Sails under the lily pads on fins like wet silk.' },
  { id: 'mossback', name: 'Mossback', rarity: 'Uncommon', kg: [0.8, 2.6], cm: [30, 52], coinsPerKg: 140,
    strength: 0.65, stamina: 1.15, runs: 0.3, spots: ['lily', 'deep'], hours: ['day', 'dusk'], weight: 13,
    shape: { depth: 0.52, tail: 0.5, snout: 0.35, fin: 0.6 }, pattern: 'mottle',
    colors: { back: '#44543a', side: '#71835a', belly: '#dfe3c2', fin: '#57684a' },
    note: 'Old, slow and stubborn. It wins by simply not coming.' },
  { id: 'cinder', name: 'Cinder Trout', rarity: 'Rare', kg: [0.5, 1.8], cm: [28, 48], coinsPerKg: 260,
    strength: 0.75, stamina: 0.9, runs: 0.85, spots: ['deep'], hours: ['dawn', 'dusk'], weight: 9,
    shape: { depth: 0.36, tail: 0.85, snout: 0.7, fin: 0.65 }, pattern: 'embers',
    colors: { back: '#4a3b4f', side: '#8a5a6b', belly: '#f3d9c8', fin: '#e2703a' },
    note: 'Ember-spotted, quick as a struck match, only at first and last light.' },
  { id: 'gloom', name: 'Gloom Pike', rarity: 'Rare', kg: [1.2, 4.2], cm: [45, 82], coinsPerKg: 240,
    strength: 0.9, stamina: 1.0, runs: 0.75, spots: ['deep', 'reed'], hours: ['dusk', 'day'], weight: 8,
    shape: { depth: 0.28, tail: 0.7, snout: 1.25, fin: 0.55 }, pattern: 'bars',
    colors: { back: '#2c3e46', side: '#4d6a72', belly: '#cfdcd2', fin: '#38525c' },
    note: 'A long grey argument with teeth. Give it line when it runs.' },
  { id: 'moonmirror', name: 'Moonmirror', rarity: 'Rare', kg: [0.6, 2.2], cm: [30, 55], coinsPerKg: 320,
    strength: 0.7, stamina: 0.85, runs: 0.6, spots: ['lily', 'deep'], hours: ['dusk'], weight: 6,
    shape: { depth: 0.5, tail: 0.78, snout: 0.4, fin: 0.95 }, pattern: 'plain',
    colors: { back: '#7d8fb8', side: '#c9d6f2', belly: '#ffffff', fin: '#aebfe6' },
    note: 'Round as the moon it rises with. Collectors pay for the shine.' },
  { id: 'lantern', name: 'Old Lantern', rarity: 'Legendary', kg: [3.5, 7.5], cm: [70, 110], coinsPerKg: 520,
    strength: 1.15, stamina: 1.5, runs: 0.9, spots: ['deep'], hours: ['dusk'], weight: 2.2,
    shape: { depth: 0.44, tail: 0.85, snout: 0.55, fin: 0.9 }, pattern: 'glow',
    colors: { back: '#6b4a1f', side: '#d9a441', belly: '#fff3cf', fin: '#f2c94c' },
    note: 'The lake’s own lamp. One good dusk in the deep channel might meet it.' },
];

export const SPOTS = [
  { id: 'reed', key: '1', name: 'Reed Shallows', depth: '0.5–2 m', tint: '#7fb069',
    blurb: 'Quick bites, small bright fish.' },
  { id: 'lily', key: '2', name: 'Lily Cove', depth: '2–4 m', tint: '#57b8b2',
    blurb: 'Gliders & Moonmirrors, dawn/dusk.' },
  { id: 'deep', key: '3', name: 'Deep Channel', depth: '6–12 m', tint: '#4d7fa8',
    blurb: 'Big fish. Old Lantern at dusk.' },
];

// Tackle tiers. Rod lengthens the cast and softens tension spikes; line raises the
// breaking strain; lure speeds bites and tilts the table toward rarer fish.
export const GEAR = {
  rod: [
    { name: 'Hazel Stick', price: 0, cast: 0.78, control: 0.85, blurb: 'Cut from the bank. It bends, mostly.' },
    { name: 'Split-Cane Rod', price: 180, cast: 0.92, control: 1.0, blurb: 'Casts farther, forgives a heavy hand.' },
    { name: 'Dawnwood Rod', price: 520, cast: 1.06, control: 1.18, blurb: 'Reaches the channel’s far seam.' },
    { name: 'Ledger Master Rod', price: 1400, cast: 1.2, control: 1.38, blurb: 'Built for the fish stories are told about.' },
  ],
  line: [
    { name: 'Twine Line', price: 0, strain: 0.82, blurb: 'Snaps if you bully a big fish.' },
    { name: 'Braided Line', price: 150, strain: 1.0, blurb: 'Honest strength for honest fish.' },
    { name: 'Silk-Core Line', price: 460, strain: 1.22, blurb: 'Thin, strong, nearly invisible.' },
    { name: 'Moonwire Line', price: 1200, strain: 1.5, blurb: 'Holds Old Lantern. Probably.' },
  ],
  lure: [
    { name: 'Bread Crust', price: 0, bite: 0.85, luck: 0.9, blurb: 'Whatever is hungry, comes.' },
    { name: 'Copper Spoon', price: 140, bite: 1.05, luck: 1.1, blurb: 'Flashes like a falling coin.' },
    { name: 'Ember Fly', price: 420, bite: 1.25, luck: 1.35, blurb: 'Tied to glow at first and last light.' },
    { name: 'Lantern Lure', price: 1100, bite: 1.5, luck: 1.7, blurb: 'A small lamp the big ones cannot ignore.' },
  ],
};

export const RARITY_COLORS = {
  Common: '#b8c4b0', Uncommon: '#6fd3a7', Rare: '#7fb2f0', Legendary: '#ffd166',
};

export function speciesById(id) { return SPECIES.find(s => s.id === id); }
export function spotById(id) { return SPOTS.find(s => s.id === id); }
