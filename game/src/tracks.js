// Championship track catalogue: four selectable circuits, each with its own
// palette, roadside scenery, weather and corner layout.
export const TRACKS = [
  {
    id: 'sunset-bay', name: 'Sunset Bay', tagline: 'Beach straights · palm shade',
    difficulty: '★☆☆', weather: 'sunset', layout: 'bay',
    sky: ['#2b1055', '#7597de', '#ff7e5f', '#feb47b', '#ffe29f'],
    sun: ['#ffe259', '#ffa751', '#ff2e88'], ridge: ['#4a2a7a', '#38205f'],
    city: true, sea: true, fog: '255,158,122',
    road: [
      { road: '#4b4b5e', grass: '#22a06b', rumble: '#ff2e88', lane: '#ffe66d', shoulder: '#f4d58d' },
      { road: '#54546a', grass: '#1d8f5f', rumble: '#ffffff', lane: '#ffe66d', shoulder: '#eecf8a' },
    ],
    scenery: ['palm', 'neonSign', 'lamp', 'billboard', 'umbrella', 'tower', 'rock'],
    card: ['#ff7e5f', '#ff2e88'], icon: '🌅',
  },
  {
    id: 'neon-night-market', name: 'Neon Night Market', tagline: 'Lantern alleys · rain sparkle',
    difficulty: '★★☆', weather: 'rain', layout: 'market',
    sky: ['#05051f', '#141b4d', '#3b1d6e', '#7b2d8b', '#c73e7d'],
    sun: ['#b8f7ff', '#4cc9f0', '#4361ee'], ridge: ['#171238', '#100c2c'],
    city: true, sea: false, fog: '90,80,200',
    road: [
      { road: '#2e2e46', grass: '#173a4d', rumble: '#00f5d4', lane: '#fee440', shoulder: '#3d348b' },
      { road: '#363652', grass: '#12303f', rumble: '#f72585', lane: '#fee440', shoulder: '#463a9e' },
    ],
    scenery: ['lantern', 'stall', 'neonSign', 'lamp', 'tower', 'billboard', 'lantern'],
    card: ['#4361ee', '#f72585'], icon: '🏮',
  },
  {
    id: 'snowpeak', name: 'Snowpeak Pass', tagline: 'Icy hairpins · falling snow',
    difficulty: '★★★', weather: 'snow', layout: 'peak',
    sky: ['#274690', '#5f8dd3', '#a8c8ec', '#dceefb', '#ffffff'],
    sun: ['#ffffff', '#ffe9a8', '#ffb703'], ridge: ['#7fa8d9', '#5b84bd'],
    city: false, sea: false, fog: '220,238,251',
    road: [
      { road: '#5a6478', grass: '#eef6ff', rumble: '#e63946', lane: '#ffffff', shoulder: '#cfe4f7' },
      { road: '#646e84', grass: '#e2eefb', rumble: '#ffffff', lane: '#ffe66d', shoulder: '#bfd9f2' },
    ],
    scenery: ['pine', 'snowman', 'lamp', 'rock', 'pine', 'billboard', 'pine'],
    card: ['#5f8dd3', '#a8dadc'], icon: '❄️',
  },
  {
    id: 'desert-dunes', name: 'Desert Dunes', tagline: 'Cactus jumps · heat haze',
    difficulty: '★★☆', weather: 'heat', layout: 'dunes',
    sky: ['#3d348b', '#9d4edd', '#ff8500', '#ffb703', '#ffe8a3'],
    sun: ['#fff3b0', '#ffb703', '#fb8500'], ridge: ['#9c6644', '#7f5539'],
    city: false, sea: false, fog: '255,183,3',
    road: [
      { road: '#6b5b73', grass: '#e9c46a', rumble: '#e76f51', lane: '#ffffff', shoulder: '#f4a261' },
      { road: '#75637d', grass: '#dfb95c', rumble: '#ffffff', lane: '#ffe66d', shoulder: '#e76f51' },
    ],
    scenery: ['cactus', 'rock', 'billboard', 'cactus', 'lamp', 'tower', 'cactus'],
    card: ['#fb8500', '#ffb703'], icon: '🌵',
  },
];

export function trackById(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}
