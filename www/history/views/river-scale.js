// Dates follow the catalogue's signed-year convention, including across BCE/CE.
export const SEGMENTS = [
  { older: 13.8e9, younger: 4e9, u0: 0, u1: .10 },
  { older: 4e9, younger: 6e6, u0: .10, u1: .26, log: true },
  { older: 6e6, younger: 4096, u0: .26, u1: .38, log: true },
  { older: 4096, younger: 2247, u0: .38, u1: .56 },
  { older: 2247, younger: 658, u0: .56, u1: .82 },
  { older: 658, younger: 0, u0: .82, u1: 1 },
]

export function ageToU(age) {
  if (age >= SEGMENTS[0].older) return 0
  if (age <= 0) return 1
  const { older, younger, u0, u1, log } = SEGMENTS.find(s => age >= s.younger)
  if (age === younger) return u1
  const fraction = log ? Math.log(older / age) / Math.log(older / younger)
    : (older - age) / (older - younger)
  return u0 + fraction * (u1 - u0)
}

export const yearToU = year => ageToU(2026 - year)

// Story chapters cross changes of scale. Frame the whole chapter, including its edges.
const edges = [0, .10, .26, yearToU(-800), yearToU(500), yearToU(1500), 1]
export const ERA_PRESETS = {
  overview: { u0: 0, u1: 1 },
  dynasties: { u0: ageToU(5026), u1: 1 },
  ...Object.fromEntries(edges.slice(1).map((u1, i) => [i, { u0: edges[i], u1 }])),
}

// Half-open intervals allow adjacent reigns to share a lane. Keep source order.
export function packLanes(items) {
  const ends = []
  const rows = items.map(item => ({
    ...item,
    u0: item.u0 ?? ageToU(item.yearsAgoStart),
    u1: item.u1 ?? ageToU(item.yearsAgoEnd),
  }))
  for (const row of [...rows].sort((a, b) => a.u0 - b.u0)) {
    const free = ends.findIndex(end => end <= row.u0)
    row.lane = free < 0 ? ends.length : free
    ends[row.lane] = row.u1
  }
  return rows
}
