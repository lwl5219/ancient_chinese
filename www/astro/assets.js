// Numeric indices match data.js. All other names are scene-local lookups.
export const surfaces = [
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

export const satellites = ['io', 'europa', 'ganymede', 'callisto', 'charon', 'titan'];
export const rocks = ['basalt', 'eros', 'ice', 'bennu'];
export const relief = [1, 3, 4, 9, 10, 11];
export const maps = [
  ...surfaces,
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
  'ceres',
  'pluto',
  'rings',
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
