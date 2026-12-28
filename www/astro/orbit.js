import { bodies } from './data.js';

// AU. Derive the ellipse from the two apsides rather than the rounded e and a.
const { perihelion: q, aphelion: Q, inclination } = bodies[16];
const a = (Q + q) / 2,
  b = Math.sqrt(Q * q),
  e = (Q - q) / (Q + q);
const tilt = (inclination * Math.PI) / 180;

// Positive y is ecliptic north. A prograde orbit goes from +x towards -z.
// Rotate about the line of nodes once, including the retrograde sense.
export function halleyPosition(E) {
  const y = b * Math.sin(E);
  return [a * (Math.cos(E) - e), y * Math.sin(tilt), -y * Math.cos(tilt)];
}
export function eccentricAnomaly(mean) {
  const M = Math.atan2(Math.sin(mean), Math.cos(mean));
  let E = M + 0.85 * e * Math.sign(M);
  for (let i = 0; i < 10; i++) {
    const correction = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= correction;
    if (Math.abs(correction) < 1e-10) break;
  }
  return E;
}
