import * as T from 'three'

/**
 * Light shared by everything on a Grand Prix course: the sun with its shadows,
 * open sky, lamps at night, and a cheap reflection of the sky. Shaders take
 * `LIT_PARS` and the uniforms in `lit`.
 */

/** How shaders are built. Set it before anything on the course is. */
export const look = {
  /** Shadows and rich surfaces. Phones go without. */
  fine: false,
  /** Does this course have lamps? */
  lamps: false,
  /** Does scenery open up where it hides the kart? For mazes. */
  peep: false,
  /** Can parts of this place go dark by themselves? For battles. */
  gloom: false,
}

export const lit = {
  /** Toward the sun, or the moon at night. */
  uSunDir: { value: new T.Vector3(0, 1, 0) },
  /** Its colour times its power. */
  uSunHue: { value: new T.Color() },
  uZenith: { value: new T.Color() },
  uEarth: { value: new T.Color() },
  uCloud: { value: new T.Color() },
  /** 0 by day, 1 on a dark night. */
  uNight: { value: 0 },
  /** How much of the lamps shows. By day that is little or nothing. */
  uLamps: { value: 0 },
  /** Frost lying on what faces up. */
  uFrost: { value: 0 },
  /** How hard shadows are: 1 in the sun, less under cloud. */
  uCast: { value: 1 },
  /** Static scenery as the sun sees it. */
  uSunMap: { value: null as T.Texture | null },
  uSunMat: { value: new T.Matrix4() },
  /** Karts and hazards around this pane's driver. */
  uNearMap: { value: null as T.Texture | null },
  uNearMat: { value: new T.Matrix4() },
  uNear: { value: 0 },
  /** 1 for nine fetches in each shadow, 0 for four. */
  uSoft: { value: 0 },
  /**
   * Seen from above: height averaged over a small and a wide circle, then the
   * height of the bed under water.
   */
  uOpen: { value: null as T.Texture | null },
  /** Corner of that map, then one over its size. */
  uOpenBox: { value: new T.Vector4(0, 0, 1, 1) },
  uOpenOn: { value: 0 },
  /** Lamps from above: colour, then where the light comes from. */
  uLampHue: { value: null as T.Texture | null },
  uLampAim: { value: null as T.Texture | null },
  uLampBox: { value: new T.Vector4(0, 0, 1, 1) },
  /** Headlights of the four karts: place and power, then direction. */
  uBeam: { value: [0, 1, 2, 3].map(() => new T.Vector4()) },
  uBeamTo: { value: [0, 1, 2, 3].map(() => new T.Vector3()) },
  /** The road by station: see `way.ts`. */
  uWay: { value: null as T.Texture | null },
  /** Small bumps: slope in x and y, cells, speckle. */
  uRelief: { value: null as T.Texture | null },
  /** The kart that this lens follows, and how wide the hole around it is. */
  uPeep: { value: new T.Vector4() },
  /** Round places that go dark: x, z, radius, and how dark from 0 to 1. */
  uGloom: { value: [0, 1, 2, 3].map(() => new T.Vector4()) },
}

/** Compile switches for a material that uses `LIT_PARS`. */
export function litDefines() {
  const d: Record<string, string> = {}
  if (look.fine) d.FINE = ''
  if (look.lamps) d.LAMPS = ''
  if (look.peep) d.PEEP = ''
  if (look.gloom) d.GLOOM = ''
  return d
}

export const litKey = () => Object.keys(litDefines()).join()

/** For the pixels of whatever may stand between a lens and its kart. */
export const PEEP_PARS = `
#ifdef PEEP
uniform vec4 uPeep;
/** Leaves out what stands between the lens and its kart, in a fine grid. */
void peep(vec3 p, float up) {
  vec3 to = uPeep.xyz - cameraPosition;
  float far = length(to);
  to /= max(far, 0.01);
  vec3 q = p - cameraPosition;
  float s = dot(q, to);
  if (uPeep.w <= 0.0 || s > far - 1.0 || (up > 0.6 && p.y < uPeep.y - 0.4)) return;
  float r = length(q - to * s) / (uPeep.w * (0.45 + 0.55 * s / far));
  float clear = (1.0 - smoothstep(0.7, 1.0, r)) * smoothstep(1.0, 1.6, far - s);
  vec2 g = mod(floor(gl_FragCoord.xy), 4.0);
  float dither = fract(dot(g, vec2(0.25, 0.4375)) + 0.5 * mod(g.x + g.y, 2.0)) * 0.96 + 0.02;
  if (clear > dither) discard;
}
#endif`

/** Needs `uTime`, `uSky` (the horizon) and `uNoise` declared before it. */
export const LIT_PARS = `
uniform vec3 uSunDir, uSunHue, uZenith, uEarth, uCloud;
uniform float uNight, uLamps, uCast, uFrost;
const vec3 RIME = vec3(0.74, 0.82, 1.0);
#ifdef GLOOM
uniform vec4 uGloom[4];
/** What is left of the light at a point, where a place has gone dark. */
vec3 gloomy(vec3 light, vec3 p) {
  float dark = 0.0;
  for (int i = 0; i < 4; i++)
    dark += uGloom[i].w * (1.0 - smoothstep(uGloom[i].z, uGloom[i].z + 1.5, length(p.xz - uGloom[i].xy)));
  float grey = dot(light, vec3(0.3, 0.59, 0.11));
  return mix(light, mix(vec3(grey), light, 0.55) * vec3(0.16, 0.24, 0.46), min(dark, 1.0));
}
#else
vec3 gloomy(vec3 light, vec3 p) { return light; }
#endif
/**
 * How white this place is with frost. up is how far it faces the sky, and
 * patchy is noise from 0 to 1 that leaves some of the colour bare.
 */
float frostOn(float up, float patchy) {
  return smoothstep(0.12, 0.72, up) * 0.9 * smoothstep(-0.2, 0.24, uFrost * 0.86 - patchy);
}
uniform vec4 uBeam[4];
uniform vec3 uBeamTo[4];
/** What the headlights of karts throw on a point with this normal. */
vec3 beamAt(vec3 p, vec3 n) {
  float sum = 0.0;
  for (int i = 0; i < 4; i++) {
    vec3 to = p - uBeam[i].xyz;
    float d = length(to);
    if (d > 32.0) continue;
    to /= max(d, 0.01);
    float cone = smoothstep(0.82, 0.97, dot(to, uBeamTo[i]));
    sum += uBeam[i].w * cone * (0.6 + 0.4 * max(0.0, -dot(n, to)))
      * (1.0 - smoothstep(12.0, 32.0, d)) / (1.0 + d * 0.05);
  }
  return vec3(1.0, 0.86, 0.62) * sum * uNight;
}
#ifdef LAMPS
uniform sampler2D uLampHue, uLampAim;
uniform vec4 uLampBox;
/** Light that lamps and headlights throw on a point with this normal. */
vec3 lampAt(vec3 p, vec3 n) {
  if (uLamps < 0.01) return vec3(0.0);
  vec3 beam = uNight < 0.01 ? vec3(0.0) : beamAt(p, n);
  vec2 q = (p.xz - uLampBox.xy) * uLampBox.zw;
  vec3 hue = texture2D(uLampHue, q).rgb;
  if (hue.r + hue.g + hue.b < 0.004) return beam;
  // aim: metres to the lamps in x and z, their height and their reach.
  vec4 aim = texture2D(uLampAim, q);
  float rise = aim.z - p.y;
  float gone = rise / max(aim.w, 1.0);
  vec3 to = normalize(vec3(aim.x, rise + 0.6, aim.y));
  float turn = 0.32 + 0.68 * max(0.0, dot(n, to));
  return beam + hue * turn * max(0.0, 1.0 - gone * gone) * uLamps;
}
/** Lamps mirrored in a wet floor, drawn out toward the eye. */
vec3 lampGleam(vec3 p, vec3 ray) {
  if (uNight < 0.01) return vec3(0.0);
  vec2 along = normalize(ray.xz + vec2(1e-4)) ;
  vec3 sum = vec3(0.0);
  for (int i = 1; i < 4; i++) {
    vec2 q = (p.xz + along * float(i) * 2.6 - uLampBox.xy) * uLampBox.zw;
    sum += texture2D(uLampHue, q).rgb * (0.5 - 0.1 * float(i));
  }
  return sum * uNight;
}
#else
vec3 lampAt(vec3 p, vec3 n) { return uNight < 0.01 ? vec3(0.0) : beamAt(p, n); }
vec3 lampGleam(vec3 p, vec3 ray) { return vec3(0.0); }
#endif
/** The sky in this direction. */
vec3 skyAt(vec3 d) {
  vec3 up = mix(uSky, uZenith, smoothstep(0.0, 0.55, d.y));
#ifdef FINE
  // The same drift of clouds as overhead, a little blurred.
  float puff = textureLod(uNoise, d.xz / (max(d.y, 0.0) + 0.22) * 0.075, 2.0).g;
  up = mix(up, uCloud, smoothstep(0.42, 0.66, puff) * smoothstep(0.02, 0.2, d.y) * 0.8);
#endif
  return mix(mix(uEarth, uSky, 0.4) * 0.5, up, smoothstep(-0.35, 0.08, d.y));
}
#ifdef FINE
uniform highp sampler2DShadow uSunMap, uNearMap;
uniform mat4 uSunMat, uNearMat;
uniform float uNear, uSoft, uOpenOn;
uniform sampler2D uOpen;
uniform vec4 uOpenBox;
float shade4(highp sampler2DShadow map, vec3 q) {
  vec2 size = vec2(textureSize(map, 0));
  vec2 uv = q.xy * size;
  vec2 base = floor(uv + 0.5);
  vec2 s = uv + 0.5 - base;
  base -= 0.5;
  vec2 w0 = 3.0 - 2.0 * s;
  vec2 w1 = 1.0 + 2.0 * s;
  vec2 o0 = ((2.0 - s) / w0 - 1.0 + base) / size;
  vec2 o1 = (s / w1 + 1.0 + base) / size;
  return (w0.x * w0.y * texture(map, vec3(o0, q.z))
    + w1.x * w0.y * texture(map, vec3(o1.x, o0.y, q.z))
    + w0.x * w1.y * texture(map, vec3(o0.x, o1.y, q.z))
    + w1.x * w1.y * texture(map, vec3(o1, q.z))) / 16.0;
}
float shade9(highp sampler2DShadow map, vec3 q) {
  vec2 size = vec2(textureSize(map, 0));
  vec2 uv = q.xy * size;
  vec2 base = floor(uv + 0.5);
  vec2 s = uv + 0.5 - base;
  base -= 0.5;
  vec2 w[3];
  vec2 o[3];
  w[0] = 4.0 - 3.0 * s;
  w[1] = vec2(7.0);
  w[2] = 1.0 + 3.0 * s;
  o[0] = ((3.0 - 2.0 * s) / w[0] - 2.0 + base) / size;
  o[1] = ((3.0 + s) / w[1] + base) / size;
  o[2] = (s / w[2] + 2.0 + base) / size;
  float sum = 0.0;
  for (int i = 0; i < 3; i++)
    for (int j = 0; j < 3; j++)
      sum += w[i].x * w[j].y * texture(map, vec3(o[i].x, o[j].y, q.z));
  return sum / 144.0;
}
bool inside(vec3 q) {
  return all(greaterThan(q, vec3(0.002))) && all(lessThan(q, vec3(0.998)));
}
/** 1 in full sun, 0 in shadow. */
float sunAt(vec3 p, vec3 n) {
  float side = clamp(dot(n, uSunDir), 0.0, 1.0);
  float open = 1.0;
  vec3 q = (uSunMat * vec4(p + n * (0.1 + 0.3 * (1.0 - side)), 1.0)).xyz;
  if (inside(q)) open = uSoft > 0.5 ? shade9(uSunMap, q) : shade4(uSunMap, q);
  if (uNear > 0.0 && open > 0.0) {
    q = (uNearMat * vec4(p + n * (0.03 + 0.07 * (1.0 - side)), 1.0)).xyz;
    if (inside(q)) {
      vec2 rim = smoothstep(vec2(0.0), vec2(0.12), 0.5 - abs(q.xy - 0.5));
      open *= mix(1.0, shade4(uNearMap, q), rim.x * rim.y * uNear);
    }
  }
  return mix(1.0, open, uCast);
}
/** Clouds that drift over the land. */
float cloudAt(vec2 p) {
  float c = texture2D(uNoise, p * 0.0021 + vec2(uTime * 0.0016, uTime * 0.0007)).g;
  return 1.0 - 0.42 * smoothstep(0.5, 0.72, c) * uCast;
}
/** How much open sky a point sees: less at the foot of things. */
float openAt(vec3 p) {
  if (uOpenOn < 0.5) return 1.0;
  vec2 h = texture2D(uOpen, (p.xz - uOpenBox.xy) * uOpenBox.zw).rg - p.y;
  float close = max(0.0, h.x - 0.12);
  float wide = max(0.0, h.y - 0.4);
  return (1.0 - 0.42 * close / (close + 1.1)) * (1.0 - 0.24 * wide / (wide + 5.0));
}
/** Sun and sky mirrored in a shiny coat. */
vec3 coatAt(vec3 n, vec3 view, float open, float tight) {
  vec3 ray = reflect(-view, n);
  float f = pow(1.0 - clamp(dot(view, n), 0.0, 1.0), 4.0);
  float hot = pow(max(0.0, dot(ray, uSunDir)), tight);
  return skyAt(ray) * (0.05 + 0.75 * f) + uSunHue * hot * open * (0.25 + f) * tight * 0.012;
}
#else
float sunAt(vec3 p, vec3 n) { return 1.0; }
float cloudAt(vec2 p) { return 1.0; }
float openAt(vec3 p) { return 1.0; }
#endif
`

/** The lights loop, with the sun held back by `sunlit`. */
export const LIT_LOOP = T.ShaderChunk.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  `getDirectionalLightInfo( directionalLight, directLight );
    directLight.color *= sunlit;`,
)
