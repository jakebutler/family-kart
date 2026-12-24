import { SKIES } from '../../skies'
import type { LapSky } from '../../sky'
import type { Theme } from '../../theme'
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { clamp, ease } from '../../mesh'

/** Marine haze that burns off, a violet dusk, then a night flight. */
const laps: LapSky[] = [
  {
    ...SKIES.noon,
    zenith: '#1560c4',
    horizon: '#a9dcf2',
    fog: '#a4d2e8',
    near: 90,
    far: 330,
    sun: '#ffedc4',
    hemiSky: '#d6e9fb',
    hemiGround: '#b39f72',
    at: [152, 44],
    cover: 0.34,
    sunPower: 2.95,
    hemiPower: 1.5,
    saturation: 1.16,
  },
  {
    ...SKIES.sunset,
    zenith: '#343c98',
    horizon: '#ff9d86',
    fog: '#bd8bb0',
    near: 100,
    far: 420,
    cloud: '#f48fa2',
    cover: 0.44,
    sun: '#ff9560',
    sunPower: 2.1,
    hemiSky: '#b9aef4',
    hemiGround: '#8f6a96',
    hemiPower: 1.7,
    // Straight ahead as karts leave the runway, and low over the sea.
    at: [252, 13],
    night: 0.62,
    dust: 0.4,
  },
  {
    ...SKIES.night,
    near: 60,
    far: 320,
    at: [215, 38],
    // Moonlight on pale sand: a bright, blue night.
    zenith: '#081244',
    horizon: '#3d50a0',
    fog: '#27387a',
    hemiSky: '#8ea6f2',
    hemiGround: '#5a5a86',
    sunPower: 1.5,
    hemiPower: 1.45,
    // Clear sea air. So many lamps and fires would drown it in their glow.
    dust: 0.35,
  },
]

/** The evening before that dusk. */
const gold: Partial<LapSky> = {
  zenith: '#4a5fb0',
  horizon: '#ffca7e',
  fog: '#f6bd86',
  near: 70,
  far: 320,
  cloud: '#ffb48c',
  sun: '#ffbe6a',
  sunPower: 2.7,
  hemiSky: '#ffdfc4',
  hemiGround: '#a4766a',
  hemiPower: 1.6,
  night: 0.25,
  dust: 1,
}

/** Space is black, the sun is white, and the Earth shines up from below. */
const space = (lap: number): Partial<LapSky> => ({
  zenith: '#01020a',
  horizon: '#050a1e',
  fog: '#04081a',
  near: 900,
  far: 2600,
  cover: 0,
  rain: 0,
  wet: 0,
  // Nothing hangs between the lens and the stars.
  dust: 0,
  bloom: 1.1,
  saturation: 1.14,
  lift: '#000000',
  ...[
    {
      sun: '#fff2da',
      sunPower: 2.05,
      hemiSky: '#4f64a4',
      hemiGround: '#6fa2e6',
      hemiPower: 0.85,
      night: 0.5,
      gain: '#ffffff',
    },
    {
      sun: '#cfe0ff',
      sunPower: 1.9,
      hemiSky: '#5a6cb4',
      hemiGround: '#4fbfae',
      hemiPower: 0.95,
      night: 0.85,
      gain: '#f4fbff',
    },
    {
      sun: '#b8ccff',
      sunPower: 1.6,
      hemiSky: '#6a5aa8',
      hemiGround: '#5a7ad0',
      hemiPower: 1.1,
      night: 1,
      gain: '#fff4f0',
    },
  ][clamp(lap, 1, 3) - 1],
})

/** Height of a deck of cloud. The town is seen from below it, orbit from above. */
export const DECK = 195
/** How much of orbit a lens at this height sees: the blue turns to black. */
export const aloft = (y: number) => ease(DECK - 9, DECK + 67, y)
/** How deep in cloud it is. There one world is taken away for the other. */
const thick = (y: number) => 1 - ease(6, 19, Math.abs(y - DECK))

/** In the cloud nothing shows but whoever flies beside. */
const cloud = (lap: number): Partial<LapSky> => ({
  near: 26,
  far: 70,
  fog: ['#dfeaf6', '#efb4b4', '#4a5a9c'][clamp(lap, 1, 3) - 1],
})

/**
 * Above it the station is as black as the sky around it, and comes out of the
 * dark as one gets nearer.
 */
const dark: Partial<LapSky> = { near: 30, far: 190, fog: '#191034' }

const places: NonNullable<Theme['sky']['places']> = [
  // No daylight reaches the X-ray machine.
  {
    s0: S.hall + 6,
    s1: S.xray - 2,
    ease: 5,
    air: {
      sunPower: 0.25,
      hemiPower: 0.34,
      hemiSky: '#6f8fd0',
      hemiGround: '#28355c',
      // Hardly any of the hall's lamps shine in here.
      night: 0.2,
      lamps: 0.4,
      bloom: 1.2,
      dust: 0,
      fog: '#0a1430',
      saturation: 1.3,
      gain: '#c8dcff',
    },
  },
  // Lamps and tinted windows.
  {
    s0: S.xray + 4,
    s1: S.carousel - 4,
    ease: 8,
    air: {
      hemiPower: 1.5,
      hemiSky: '#fff0dc',
      hemiGround: '#c8a888',
      lamps: 1,
      dust: 0.5,
    },
  },
  {
    s0: S.cabin[0] + 4,
    s1: S.cabin[1],
    ease: 6,
    air: {
      hemiPower: 1.45,
      hemiSky: '#ffe9d0',
      hemiGround: '#c08a6a',
      lamps: 1,
    },
  },
  // The second lap leaves in a long gold evening. The sun has all but gone by
  // the time it comes home. It turns to gold little by little after the start,
  // so that the third lap can go from dusk to night there.
  {
    s0: 0,
    s1: S.fall[0],
    air: (lap) => (lap === 2 ? gold : {}),
    share: (s: number) => (s < S.fall[0] ? ease(0, 150, s) : 0),
  },
  // The higher one flies, the farther one sees.
  {
    s0: S.launch[0],
    s1: S.fall[1],
    air: { near: 170, far: 900 },
    share: (_s: number, y: number) => ease(26, 110, y),
  },
  {
    s0: S.launch[0],
    s1: S.fall[1],
    air: space,
    share: (_s: number, y: number) => aloft(y),
    apart: 'orbit',
  },
  {
    s0: S.launch[0],
    s1: S.wheel,
    air: dark,
    share: (_s: number, y: number) =>
      ease(DECK + 3, DECK + 11, y) * (1 - ease(DECK + 44, DECK + 108, y)),
  },
  {
    s0: S.launch[0],
    s1: S.fall[1],
    air: cloud,
    share: (_s: number, y: number) => thick(y),
  },
  // From above the cloud no water shows but what the sky paints. It comes back
  // once the air is clear enough for it not to look like a wall.
  {
    s0: S.launch[0],
    s1: S.fall[1],
    air: {},
    share: (_s: number, y: number) => (y > DECK - 13 ? 1 : 0),
    dry: true,
  },
]

/**
 * What lies beyond the fog. The bay in the south and west, mountains to the
 * north-west, a wooded headland to the south and the city in the east, where
 * planes come down one behind the other like beads on a string.
 */
const ground = `
  float deg = az * 360.0 - 180.0;
  float flat_ = smoothstep(64.0, 56.0, abs(mod(deg + 105.0 + 540.0, 360.0) - 180.0));
  if (d.y < 0.004 && flat_ > 0.0) {
    vec3 deep = mix(vec3(0.03, 0.34, 0.44), uZenith * 0.7, 0.35) * mix(1.0, 0.3, uNight);
    vec3 bay = mix(deep, uFog, 0.2 + 0.7 * smoothstep(-0.12, -0.004, d.y));
    // The path of the sun, or of the moon.
    float path = pow(max(0.0, dot(normalize(d.xz), normalize(uDir.xz))), 60.0);
    float wink = texture2D(uNoise, vec2(az * 60.0, 0.4 / (0.012 - d.y)) + uTime * 0.01).g;
    bay += uSun * path * smoothstep(0.5, 0.7, wink) * 0.9;
    col = mix(col, bay, flat_);
  }
  // Mountains that run down into the sea.
  float range = 1.0 - smoothstep(4.0, 52.0, abs(mod(deg + 30.0 + 540.0, 360.0) - 180.0));
  float back = range * (0.075 + 0.035 * peak(az, 60.0, 3.0) + 0.012 * peak(az, 170.0, 7.0));
  float fore = range * (0.04 + 0.03 * peak(az, 44.0, 9.0) + 0.012 * peak(az, 130.0, 2.0));
  if (d.y < back)
    col = mix(uFog, mix(uZenith, uHorizon, 0.5), smoothstep(-0.02, 0.1, d.y) * 0.8);
  if (d.y < fore)
    col = mix(uFog, mix(uZenith * 0.7 + vec3(0.08, 0.05, 0.0), uHorizon, 0.25), smoothstep(-0.03, 0.08, d.y) * 0.85);
  // The headland, with one lighthouse at its end.
  float head = 1.0 - smoothstep(10.0, 34.0, abs(mod(deg - 172.0 + 540.0, 360.0) - 180.0));
  float hill = head * (0.052 + 0.014 * peak(az, 70.0, 4.0));
  if (d.y < hill)
    col = mix(uFog, mix(uZenith * 0.5 + vec3(0.05, 0.12, 0.05), uHorizon, 0.3), smoothstep(-0.02, 0.05, d.y) * 0.85);
  // Down town. From high up it lies a little below the horizon.
  float mid = abs(mod(deg - 74.0 + 540.0, 360.0) - 180.0);
  float foot = d.y + min(0.03, uEye.y * 0.0001);
  if (mid < 26.0 && d.y < 0.2 && foot > -0.004) {
    float lot = floor(deg / 1.15);
    float r = fract(sin(lot * 12.9898) * 43758.5);
    float tall = (0.02 + 0.1 * r * r) * smoothstep(26.0, 6.0, mid) + 0.012;
    float gap = step(0.08 + 0.2 * fract(r * 7.0), fract(deg / 1.15));
    if (foot < tall * gap) {
      vec3 wall = mix(uZenith * 0.6 + vec3(0.1, 0.09, 0.1), uHorizon, 0.42 + 0.2 * r);
      col = mix(uFog, wall, 0.25 + 0.6 * smoothstep(-0.01, 0.07, foot));
      vec2 pane = vec2(fract(deg * 5.0), fract(foot * 170.0));
      float on = step(0.45, fract(sin(floor(deg * 5.0) * 7.1 + floor(foot * 170.0) * 31.7) * 4375.5));
      col += vec3(1.0, 0.76, 0.4) * uNight * on * step(0.3, pane.x) * step(0.4, pane.y) * 1.1;
    }
  }
  for (int i = 0; i < 5; i++) {
    float u = fract(float(i) * 0.2 + uTime * 0.008);
    float r = 1.4708 + 0.3 * u * u;
    vec3 spot = normalize(vec3(sin(r), mix(0.34, 0.035, u), -cos(r)));
    float near_ = dot(d, spot);
    col += vec3(1.0, 0.9, 0.7) * (0.35 + 1.3 * uNight)
      * (smoothstep(0.999975, 0.999992, near_) * 2.0 + pow(max(0.0, near_), 24000.0) * 0.7)
      * smoothstep(0.0, 0.08, u) * smoothstep(1.0, 0.94, u);
  }
`

/**
 * The Earth from orbit: a globe just below, near enough to fill half of the
 * view, with the coast of California at dusk, its islands and its cities.
 */
const orbit = `
  {
    vec3 black = vec3(0.0025, 0.004, 0.012);
    // Stars, many small ones and a few big ones, and the Milky Way.
    vec3 axis = normalize(vec3(0.35, 0.55, 0.76));
    float band = 1.0 - abs(dot(d, axis));
    float dust = texture2D(uNoise, d.xz * 1.7 + d.y).g * texture2D(uNoise, d.zy * 3.1).r;
    vec3 sky = black + vec3(0.10, 0.11, 0.19) * pow(band, 14.0) * (0.25 + 1.6 * dust);
    sky += vec3(0.16, 0.07, 0.14) * pow(band, 30.0) * dust;
    for (int k = 0; k < 2; k++) {
      float size = k == 0 ? 130.0 : 52.0;
      vec3 g = d * size;
      vec3 cell = floor(g);
      float seed = fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5);
      vec3 spot = 0.25 + 0.5 * fract(seed * vec3(17.0, 131.0, 977.0));
      float rare = k == 0 ? 0.9 : 0.955;
      float glint = smoothstep(k == 0 ? 0.2 : 0.13, 0.0, length(g - cell - spot)) * step(rare, seed);
      vec3 tint = mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.86, 0.66), fract(seed * 7919.0));
      sky += tint * glint * (k == 0 ? 0.9 : 2.6) * (0.5 + (seed - rare) / (1.0 - rare));
    }
    // The sun stands just above the rim, on the side that it lights.
    vec3 low = normalize(vec3(uDir.x, 0.0, uDir.z));
    // The higher the lens, the deeper lies the rim and the smaller the land.
    float DIP = mix(0.045, 0.235 + 0.02 * uNight, smoothstep(188.0, 268.0, uEye.y));
    vec3 sunAt = normalize(low * cos(DIP - 0.035) - vec3(0.0, sin(DIP - 0.035), 0.0));
    float near_ = max(0.0, dot(d, sunAt));
    // A globe of radius 1, with the lens a little above it.
    float D = 1.0 / cos(DIP);
    float b = D * d.y;
    float gap = sqrt(max(0.0, D * D - b * b));
    float disc_ = b * b - D * D + 1.0;
    float side_ = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), low.xz);
    float day = 1.0 - 0.82 * smoothstep(0.55, 0.95, uNight);
    if (b < 0.0 && disc_ > 0.0) {
      float t = -b - sqrt(disc_);
      vec3 n = vec3(0.0, D, 0.0) + t * d;
      // It turns below us, to and fro across the coast.
      float turn = 0.05 * sin(uTime * 0.012);
      vec2 p = n.xz + vec2(turn - 0.03, 0.02 + uTime * 0.0001);
      vec2 w = texture2D(uNoise, p * 1.3).rg - 0.5;
      float fine = texture2D(uNoise, p * 6.0).g - 0.5;
      float finer = texture2D(uNoise, p * 22.0).r - 0.5;
      // The coast runs from the north-west to the south-east, with one bay.
      float shore = p.x * 0.82 - p.y * 0.42 + w.x * 0.055 + fine * 0.016 + finer * 0.005;
      shore += 0.02 * exp(-pow((p.y + 0.02) * 24.0, 2.0));
      float isle = 0.0;
      isle = max(isle, 1.0 - length((p - vec2(-0.045, 0.045)) * vec2(1.0, 2.4)) * 95.0 + fine * 2.0);
      isle = max(isle, 1.0 - length((p - vec2(-0.075, 0.012)) * vec2(1.0, 2.0)) * 120.0 + fine * 2.0);
      float land_ = max(smoothstep(-0.0015, 0.0015, shore), smoothstep(0.0, 0.9, isle + finer * 1.6));
      float high_ = smoothstep(0.02, 0.09, shore) * (0.5 + 1.4 * max(0.0, w.y + fine * 0.7 + 0.2));
      vec3 sea = mix(vec3(0.012, 0.07, 0.19), vec3(0.03, 0.2, 0.34), smoothstep(-0.03, 0.0, shore));
      vec3 soil = mix(vec3(0.2, 0.24, 0.12), vec3(0.42, 0.31, 0.19), smoothstep(0.1, 0.6, high_));
      soil = mix(soil, vec3(0.5, 0.42, 0.33), smoothstep(0.08, 0.2, shore));
      soil *= 0.8 + 1.2 * (finer + 0.3);
      vec3 globe = mix(sea, soil, land_);
      // The sun's path on the water.
      vec3 h = normalize(sunAt - d);
      globe += uSun * pow(max(0.0, dot(n, h)), 180.0) * (1.0 - land_) * 1.6 * day;
#ifdef FINE
      // Weather in three sizes: fronts, heaps and shreds.
      vec2 wind = vec2(uTime * 0.00012, 0.0);
      float fronts = texture2D(uNoise, p * vec2(1.1, 1.9) + 0.3).r - 0.5
        + 0.5 * (texture2D(uNoise, p * vec2(3.1, 4.6) + 0.7).g - 0.5);
      vec2 up_ = low.xz * 0.004;
      float heap = texture(uSkin, vec3(p * 5.0 + wind, CLOUD), 1.6).r - 0.5
        + 0.5 * (texture(uSkin, vec3(p * 17.0 + wind, CLOUD), 2.6).r - 0.5);
      float cloud = smoothstep(0.1, 0.5, fronts * 1.25 + heap);
      float heap2 = texture(uSkin, vec3((p + up_) * 5.0 + wind, CLOUD)).r - 0.5
        + 0.5 * (texture(uSkin, vec3((p + up_) * 17.0 + wind, CLOUD)).r - 0.5);
      float shadow = smoothstep(0.1, 0.5, fronts * 1.25 + heap2);
#else
      float cloud = smoothstep(0.02, 0.3, texture2D(uNoise, p * 2.6 + 0.3 + uTime * 0.0002).r - 0.5 + 0.5 * (texture2D(uNoise, p * 11.0).g - 0.5));
      float shadow = smoothstep(0.02, 0.3, texture2D(uNoise, p * 2.6 + 0.296 + uTime * 0.0002).r - 0.5 + 0.5 * (texture2D(uNoise, p * 11.0 - 0.01).g - 0.5));
#endif
      // Lit on the side of the sun, grey on the other.
      vec3 fluff = vec3(0.86, 0.9, 0.97) * (0.82 + 0.5 * clamp(cloud - shadow, -0.4, 0.4));
      globe = mix(globe * (1.0 - 0.45 * shadow), fluff, cloud * 0.94);
      // Dusk creeps over it, away from the sun.
      float lit_ = smoothstep(-0.16, 0.2, dot(n.xz, low.xz) + 0.06) * day;
      vec3 dusk = mix(vec3(1.0, 0.52, 0.28), vec3(1.0), smoothstep(0.1, 0.75, lit_));
      vec3 seen_ = globe * dusk * (0.05 + 1.05 * lit_);
      // Cities: a basin full of streets, and towns along the coast road.
      float dark = 1.0 - smoothstep(0.1, 0.6, lit_);
      vec2 grid = abs(fract(p * vec2(420.0, 420.0) + w * 3.0) - 0.5);
      float streets = smoothstep(0.36, 0.5, max(grid.x, grid.y));
      float basin = exp(-pow(length((p - vec2(0.03, -0.005)) * vec2(1.0, 1.5)) * 32.0, 2.0));
      float north_ = exp(-pow(length(p - vec2(-0.055, -0.12)) * 46.0, 2.0));
      float along = exp(-pow((shore - 0.006) * 110.0, 2.0)) * smoothstep(0.52, 0.72, texture2D(uNoise, p * 9.0).r);
      float town_ = max(max(basin, north_), along * 0.8) + 0.35 * smoothstep(0.64, 0.8, texture2D(uNoise, p * 15.0).g) * smoothstep(0.2, 0.0, shore);
      float spark = smoothstep(0.48, 0.75, texture2D(uNoise, p * 60.0).r);
      seen_ += mix(vec3(1.0, 0.56, 0.2), vec3(1.0, 0.86, 0.6), spark) * land_ * dark * town_
        * (0.25 + 1.1 * streets + 1.6 * spark) * (1.0 - 0.7 * cloud) * (0.5 + 0.9 * uNight);
      // Air: blue haze that thickens toward the rim.
      float edge_ = 1.0 - max(0.0, dot(n, -d));
      vec3 air_ = mix(vec3(0.16, 0.42, 1.0), vec3(1.0, 0.55, 0.3), pow(side_, 6.0) * 0.7);
      seen_ = mix(seen_, air_ * (0.18 + 0.85 * day * (0.35 + 0.65 * side_)), pow(edge_, 2.6) * 0.85);
      // Northern lights over the night side, seen from above.
      if (uNight > 0.6) {
        float curl = sin(p.x * 60.0 + 4.0 * sin(p.y * 34.0 + uTime * 0.2) + uTime * 0.1);
        float fold = pow(max(0.0, curl), 9.0) * smoothstep(-0.05, -0.17, p.y);
        seen_ += mix(vec3(0.1, 1.0, 0.45), vec3(0.6, 0.2, 1.0), edge_) * fold * (uNight - 0.6) * 1.9;
      }
      sky = seen_;
    } else {
      // The thin blue line, and above it a paler one.
      // Measured in radians above the rim of the globe.
      float over = asin(clamp(d.y, -1.0, 1.0)) + DIP;
      float thin = 1.0;
      vec3 rim = mix(vec3(0.2, 0.5, 1.0), vec3(1.0, 0.62, 0.34), pow(side_, 7.0) * 0.8);
      sky += rim * exp(-over * 34.0) * (0.35 + 1.2 * day * side_) * thin;
      sky += vec3(0.25, 0.75, 0.5) * exp(-pow((over - 0.075) * 60.0, 2.0)) * 0.05 * thin;
      if (uNight > 0.6) {
        float ray = texture2D(uNoise, vec2(az * 26.0 + uTime * 0.004, over * 0.9)).g;
        float veil = exp(-pow((over - 0.09) * 15.0, 2.0)) * smoothstep(0.35, 0.8, ray);
        float north_ = smoothstep(0.1, 0.9, -d.z * 0.8 + 0.3);
        sky += mix(vec3(0.12, 1.0, 0.5), vec3(0.7, 0.25, 1.0), smoothstep(0.05, 0.16, over)) * veil * north_ * (uNight - 0.6) * 2.6 * thin;
      }
      sky += uSun * smoothstep(0.99968, 0.99982, near_) * 16.0 * (0.4 + 0.6 * day);
    }
    // Glare over the rim.
    sky += uSun * (pow(near_, 900.0) * 1.5 + pow(near_, 90.0) * 0.32 + pow(near_, 10.0) * 0.05) * (0.35 + 0.65 * day);
    // Blue turns to violet and then to black, from the top of the sky down.
    float over_ = max(0.0, d.y + 0.1);
    float dark_ = smoothstep(0.15, 0.95, uPlace + 1.1 * over_ * uPlace * (1.0 - uPlace));
    col = mix(col, sky, d.y < 0.0 ? smoothstep(0.1, 0.5, uPlace) : dark_);
    float way_ = smoothstep(0.05, 0.4, uPlace) * smoothstep(1.0, 0.62, uPlace);
    // Below there is the bay, which stays as blue as it was.
    col += vec3(0.24, 0.1, 0.5) * way_ * exp(-over_ * 2.4) * (0.35 + 0.65 * day) * smoothstep(-0.2, 0.02, d.y);
    // A deck of cloud, which closes as one gets near. Through its holes one
    // sees whatever lies behind it, and in the middle of it nothing but wisps.
    float off_ = uEye.y - ${DECK.toFixed(1)};
    float deep_ = abs(off_);
    if (deep_ < 96.0) {
      float shut = 1.0 - smoothstep(5.0, 30.0, deep_);
      vec3 lit0 = uCloud * (1.06 - 0.12 * uNight);
      vec3 dim0 = mix(uCloud * 0.56, mix(uZenith, uHorizon, 0.45), 0.4);
      if (off_ * d.y < 0.0) {
        float way0 = min(3000.0, -off_ / d.y);
        vec2 q = uEye.xz + d.xz * way0;
        vec2 toward = uDir.xz * 16.0;
        float heap0 = texture2D(uNoise, q / 640.0).r * 0.5
          + texture2D(uNoise, q / 210.0).g * 0.32 + texture2D(uNoise, q / 64.0).r * 0.18;
        float heap1 = texture2D(uNoise, (q + toward) / 640.0).r * 0.5
          + texture2D(uNoise, (q + toward) / 210.0).g * 0.32 + texture2D(uNoise, (q + toward) / 64.0).r * 0.18;
        float edge0 = mix(0.5, 0.05, shut);
        float body0 = smoothstep(edge0, edge0 + 0.16, heap0);
        float lit1 = clamp(0.62 + (heap0 - heap1) * 5.0 + (heap0 - 0.5) * 0.8, 0.0, 1.0);
        float gone = smoothstep(420.0, 1500.0, way0) + smoothstep(60.0, 96.0, deep_);
        col = mix(col, mix(dim0, lit0, lit1), body0 * max(0.0, 1.0 - gone) * 0.97);
      }
      // Wisps that rush past, and on the last night a flash of light in them.
      // It tears open slowly at its lower side.
      float core = 1.0 - smoothstep(3.0, off_ < 0.0 ? 22.0 : 13.0, deep_);
      if (core > 0.0) {
        float round_ = atan(d.z, d.x) * 0.1592;
        float rush = texture2D(uNoise, vec2(round_ * 5.0, d.y * 0.42 - off_ * 0.03)).g;
        float fine0 = texture2D(uNoise, vec2(round_ * 17.0, d.y * 0.9 - off_ * 0.07)).r;
        vec3 wisp = mix(dim0, lit0 * 1.08, smoothstep(0.25, 0.75, rush * 0.65 + fine0 * 0.35));
        wisp += uSun * pow(max(0.0, dot(d, uDir)), 5.0) * 0.5;
        wisp += vec3(0.75, 0.85, 1.3) * smoothstep(0.7, 1.0, uNight)
          * step(0.55, fract(sin(floor(uTime * 11.0)) * 4375.85)) * smoothstep(0.35, 0.8, rush) * 0.9;
        float hole = 1.0 - smoothstep(0.3, 0.7, rush * 0.7 + fine0 * 0.3);
        col = mix(col, wisp, clamp(core * 1.9 - hole * 0.9, 0.0, 1.0));
      }
    }
  }
`

export const sky: Theme['sky'] = {
  laps,
  horizon: ground + orbit,
  places,
}
