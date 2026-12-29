/* Inclusive younger boundary in years before 2026. */
export const bands = [
  { minAge: 4e9, ids: ['bigbang', 'supernova', 'solar_nebula', 'earth_moon_impact'] },
  { minAge: 6e6, ids: ['hydrothermal_life', 'great_oxidation', 'cambrian', 'land_plants', 'land_colonization', 'permian', 'eoraptor', 'trex', 'dino_impact'] },
  { minAge: 2827, ids: ['lucy', 'fire_cooking', 'sapiens', 'farming', 'neolithic', 'cuneiform', 'pyramids', 'oracle_bone', 'muye'] },
  { minAge: 1527, ids: ['athens', 'confucius', 'buddha', 'alexander', 'euclid', 'qin_emperor', 'great_wall', 'silk_road', 'caesar', 'cai_lun', 'western_rome'] },
  { minAge: 527, ids: ['grand_canal', 'li_shimin', 'islam', 'zhao_kuangyin', 'bi_sheng', 'compass', 'mongols', 'zhenghe_ship', 'gutenberg', 'columbus'] },
  { minAge: 0, ids: ['copernicus', 'newton', 'steam_engine', 'revolutions', 'darwin', 'electricity', 'wright_flyer', 'xinhai', 'einstein', 'founding_prc', 'apollo_space', 'internet_earth', 'ai'] },
]

export function bandFor(age) {
  return bands.findIndex(band => age >= band.minAge)
}
