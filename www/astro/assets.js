// Numeric indices match data.js. All other names are scene-local lookups.
const textures = [
  'sun',
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'pluto',
  'moon',
  'ceres',
  'eris',
];

// Small bodies share the local albedo maps, with separate tint and relief.
export const surfaces = [...textures, 'rock', 'eris', 'eris', 'rock'];
export const shapes = { 9: 'pluto', 11: 'ceres', 13: 'vesta', 14: 'haumea', 16: 'halley' };
export const satellites = ['io', 'europa', 'ganymede', 'callisto', 'charon', 'titan'];
export const rocks = ['basalt', 'eros', 'ice', 'bennu'];
export const relief = [1, 3, 4, 9, 10, 11];
export const previews = [
  ...textures.slice(0, 9),
  'sky',
  'mercury_normal',
  'mars_normal',
  'earth_normal',
  'earth_clouds',
  'earth_night',
  'earth_specular',
];
export const maps = [
  'thumbnails',
  ...previews.map((name) => 'preview_' + name),
  ...textures,
  ...satellites,
  ...relief.map((id) => surfaces[id] + '_normal'),
  'venus_surface',
  'earth_clouds',
  'earth_night',
  'earth_specular',
  'rock',
  'rock_normal',
  'saturn_ring',
  'sky',
];
export const models = [
  ...rocks,
  ...rocks.map((name) => name + '_low'),
  ...Object.values(shapes),
  'rings',
  'phobos',
  'dipole',
  'jets',
  'nebula',
];
export function textureFile(name) {
  if (!maps.includes(name)) throw new Error('Unknown texture ' + name);
  return './assets/textures/' + name + (name === 'saturn_ring' ? '.png' : '.webp');
}
export function modelFile(name) {
  if (!models.includes(name)) throw new Error('Unknown mesh ' + name);
  return './assets/models/' + name + '.glb';
}
