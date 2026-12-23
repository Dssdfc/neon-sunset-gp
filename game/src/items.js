// Item system: seven pickups with a rubber-band table so trailing karts get
// comeback tools (Missile, Star, Magnet) and leaders get defence.
export const ITEM_DEFS = {
  turbo:   { label: 'TURBO',   icon: '🔥', color: '#ff8500', blurb: 'flame boost' },
  shield:  { label: 'SHIELD',  icon: '🛡', color: '#00bbf9', blurb: 'blocks one hit' },
  banana:  { label: 'BANANA',  icon: '🍌', color: '#fee440', blurb: 'drop a slip trap' },
  star:    { label: 'STAR',    icon: '⭐', color: '#ffd60a', blurb: 'invincible + fast' },
  missile: { label: 'MISSILE', icon: '🚀', color: '#ef476f', blurb: 'homes on the kart ahead' },
  oil:     { label: 'OIL SLICK', icon: '🛢', color: '#adb5bd', blurb: 'spills a spin patch' },
  magnet:  { label: 'MAGNET',  icon: '🧲', color: '#e63946', blurb: 'pulls coins, slows rivals' },
};

export function randomItemForRank(rank) {
  const roll = Math.random();
  if (rank <= 2) {
    return roll < 0.3 ? 'banana' : roll < 0.55 ? 'oil' : roll < 0.8 ? 'shield' : 'turbo';
  }
  if (rank >= 6) {
    return roll < 0.3 ? 'missile' : roll < 0.55 ? 'turbo' : roll < 0.75 ? 'star' : roll < 0.9 ? 'magnet' : 'shield';
  }
  return roll < 0.2 ? 'turbo' : roll < 0.38 ? 'missile' : roll < 0.54 ? 'shield'
    : roll < 0.68 ? 'banana' : roll < 0.8 ? 'oil' : roll < 0.92 ? 'magnet' : 'star';
}
