// Dawnwater Ledger daily quests and the species collection: three ledger quests rotate
// with the day (land a count, land a rarity, land weight at a spot), each paying a coin
// bonus claimed from the ledger, and the collection tracks which of the lake's nine
// species have ever been landed so every new fish visibly fills the book.

import { SPECIES, speciesById, spotById } from './species.js';

const QUEST_POOL = [
  { id: 'count5', label: 'Land 5 fish today', goal: 5, reward: 120, kind: 'count' },
  { id: 'count8', label: 'Land 8 fish today', goal: 8, reward: 220, kind: 'count' },
  { id: 'rare1', label: 'Land a Rare (or better) fish', goal: 1, reward: 260, kind: 'rare' },
  { id: 'uncommon2', label: 'Land 2 Uncommon fish', goal: 2, reward: 150, kind: 'uncommon' },
  { id: 'deep2', label: 'Land 2 fish in the Deep Channel', goal: 2, reward: 180, kind: 'spot', spot: 'deep' },
  { id: 'lily2', label: 'Land 2 fish in Lily Cove', goal: 2, reward: 140, kind: 'spot', spot: 'lily' },
  { id: 'reed3', label: 'Land 3 fish in the Reed Shallows', goal: 3, reward: 130, kind: 'spot', spot: 'reed' },
  { id: 'heavy', label: 'Land a fish over 1.5 kg', goal: 1, reward: 200, kind: 'heavy' },
  { id: 'worth', label: 'Catch 600 coins of fish today', goal: 600, reward: 240, kind: 'worth' },
];

// Three quests a day, rotating deterministically so a day always offers a mix:
// one volume quest, one rarity/weight quest, one spot quest.
export function dailyQuests(game) {
  const volume = QUEST_POOL.filter(q => q.kind === 'count' || q.kind === 'worth');
  const glory = QUEST_POOL.filter(q => q.kind === 'rare' || q.kind === 'uncommon' || q.kind === 'heavy');
  const place = QUEST_POOL.filter(q => q.kind === 'spot');
  const pick = (list, salt) => list[(game.day * 2 + salt) % list.length];
  return [pick(volume, 0), pick(glory, 1), pick(place, 2)];
}

export function questProgress(game, quest) {
  const today = game.log.filter(c => c.day === game.day);
  if (quest.kind === 'count') return today.length;
  if (quest.kind === 'worth') return today.reduce((s, c) => s + c.coins, 0);
  if (quest.kind === 'rare') return today.filter(c => ['Rare', 'Legendary'].includes(speciesById(c.speciesId).rarity)).length;
  if (quest.kind === 'uncommon') return today.filter(c => speciesById(c.speciesId).rarity === 'Uncommon').length;
  if (quest.kind === 'spot') return today.filter(c => c.spot === quest.spot).length;
  if (quest.kind === 'heavy') return today.filter(c => c.kg > 1.5).length;
  return 0;
}

export function questState(game, quest) {
  if (game.questsClaimed[`${game.day}:${quest.id}`]) return 'claimed';
  return questProgress(game, quest) >= quest.goal ? 'ready' : 'open';
}

export function claimQuest(game, questId) {
  const quest = dailyQuests(game).find(q => q.id === questId);
  if (!quest || questState(game, quest) !== 'ready') return null;
  game.questsClaimed[`${game.day}:${quest.id}`] = true;
  game.coins += quest.reward;
  return quest;
}

// The collection: every species ever landed, in book order.
export function collectionProgress(game) {
  const caught = new Set(game.log.map(c => c.speciesId));
  return { caught, total: SPECIES.length, count: caught.size };
}

export function isNewSpecies(game, speciesId) {
  return game.log.filter(c => c.speciesId === speciesId).length <= 1;
}

export function rarityStars(rarity) {
  return { Common: '★', Uncommon: '★★', Rare: '★★★', Legendary: '★★★★★' }[rarity] || '★';
}

export function questSpotName(quest) {
  return quest.spot ? spotById(quest.spot).name : '';
}
