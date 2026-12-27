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
  /** Texels along the edge of a surface in `skins.ts`. */
  skin: 1024,
}

/**
 * A shadow map in which nothing lies in shadow. A shader that reads shadows
 * draws nothing at all while one of its maps is missing.
 */
export const NO_SHADOW = new T.DepthTexture(4, 4, T.UnsignedIntType)
NO_SHADOW.compareFunction = T.AlwaysCompare
NO_SHADOW.needsUpdate = true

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
  uSunMap: { value: NO_SHADOW as T.Texture },
  uSunMat: { value: new T.Matrix4() },
  /** Karts and hazards around this pane's driver. */
  uNearMap: { value: NO_SHADOW as T.Texture },
  uNearMat: { value: new T.Matrix4() },
  uNear: { value: 0 },
  /** Static scenery round this pane's lens, much finer than `uSunMap`. */
  uMidMap: { value: NO_SHADOW as T.Texture },
  uMidMat: { value: new T.Matrix4() },
  uMid: { value: 0 },
  /** Metres over which the pattern on what is stamped fades to its mean. */
  uPlain: { value: new T.Vector2(60, 100) },
  /** 2 where panes are a quarter of the screen: all looks twice as far away. */
  uSmall: { value: 1 },
  /**
   * 1 where four views share a screen: what is only there to be looked at moves
   * and shines less, so that karts, hazards and the road stand out.
   */
  uCalm: { value: 0 },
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
  /** Fires and flashes near the lens: place and reach, colour, how many. */
  uFlare: { value: [0, 1, 2, 3].map(() => new T.Vector4()) },
  uFlareHue: { value: [0, 1, 2, 3].map(() => new T.Color()) },
  uFlares: { value: 0 },
  /** The road by station: see `way.ts`. */
  uWay: { value: null as T.Texture | null },
  /** Small bumps: slope in x and y, cells, speckle. */
  uRelief: { value: null as T.Texture | null },
  /** The kart that this lens follows, and how wide the hole around it is. */
  uPeep: { value: new T.Vector4() },
  /** Round places that go dark: x, z, radius, and how dark from 0 to 1. */
  uGloom: { value: [0, 1, 2, 3].map(() => new T.Vector4()) },
  /** Colour of the ground from above, blurred, for the light it throws up. */
  uGround: { value: null as T.Texture | null },
  /** The surfaces of `skins.ts`. */
  uSkin: { value: null as T.Texture | null },
  uTone: { value: null as T.Texture | null },
  /** Matt white under this sky: facing up, facing down, and toward the sun. */
  uAbove: { value: new T.Color() },
  uBelow: { value: new T.Color() },
  uAside: { value: new T.Color() },
  /**
   * What stands round the lens, from two places on the lap: roughness by mip,
   * and on the sixth what falls on a matt surface.
   */
  uEnvA: { value: null as T.Texture | null },
  uEnvB: { value: null as T.Texture | null },
  /** Share of the second, and 0 while there is none at all. */
  uEnvMix: { value: 0 },
  /** Light from above against how bright the painted sky is. */
  uEnvGain: { value: 1 },
  uEnvOn: { value: 0 },
  /**
   * The last picture of this pane at half size, how far things were in it, and
   * from where it was taken. For water: see `SEEN`.
   */
  uPast: { value: null as T.Texture | null },
  uPastDeep: { value: null as T.Texture | null },
  uPastMat: { value: new T.Matrix4() },
  uPastOn: { value: 0 },
  /** Haze: its colour, where it starts and ends, and the glow of the sun. */
  uHaze: { value: new T.Color() },
  uHazeAt: { value: new T.Vector4(60, 225, 0, 0) },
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
/** Light on the rim of the hole. */
float peepRim = 0.0;
/**
 * Cuts a clean hole into what stands between the lens and its kart. Its edge is
 * one pixel soft, with specks that change from picture to picture.
 */
void peep(vec3 p, float up) {
  if (uPeep.w <= 0.0) return;
  vec3 to = uPeep.xyz - cameraPosition;
  float far = length(to);
  to /= max(far, 0.01);
  vec3 q = p - cameraPosition;
  float s = dot(q, to);
  float wide = uPeep.w * 0.9 * (0.45 + 0.55 * clamp(s / far, 0.0, 1.0));
  // Metres into the hole.
  float deep = min(wide - length(q - to * s), far - s - 1.25);
  float soft = fwidth(deep);
  if (up > 0.6 && p.y < uPeep.y - 0.4) return;
  float speck = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588 * floor(fract(uTime * 7.3) * 64.0), vec2(0.06711056, 0.00583715))));
  if (deep > (speck - 0.5) * soft) discard;
  peepRim = smoothstep(-5.0 * soft, 0.0, deep);
}
#endif`

/**
 * Light for any shader. Needs `uTime`, `uSky` (the horizon) and `uNoise`
 * declared before it. Directions and normals are in world space, `view` points
 * from the surface to the lens, and colours are linear.
 *
 * On `FINE` (medium and high):
 * - `sunAt(p, n)` 1 in the sun, 0 in shadow. `cloudAt(p.xz)` clouds overhead.
 * - `openAt(p)` how much sky a place sees. `bounceAt(p, n)` light off the ground.
 * - `ambientAt(n)` what a white matt surface gives back under this sky.
 * - `envAt(dir, rough)` what stands round the lens, sharp or blurred.
 * - `glintAt(f0, rough, n, view)` the highlight of the sun, to be multiplied by
 *   `sunAt`. `mirrorAt` is the same for the surroundings.
 * - `calmed(rough, n)` roughness that keeps highlights from flashing. Only
 *   for fragment shaders, so it has to be added: `LIT_PARS + CALMED`.
 * - `shareOf(ambient, all)` goes into the alpha of whatever is solid: contact
 *   shade dims that part of the light only.
 * On all: `lampAt`, `lampGlint`, `skyAt`, `airOver(colour, p)` for haze.
 *
 * Matt light is `albedo * uSunHue * dot(n, uSunDir) * sunAt(...)`.
 */
export const LIT_PARS = `
uniform vec3 uSunDir, uSunHue, uZenith, uEarth, uCloud, uHaze;
uniform vec4 uHazeAt;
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
 * Grass is deeper and yellower than anybody paints it, so that karts and boxes
 * stand out, and it grows in broad patches: dry, lush, and clover. What is not
 * green keeps its colour. broad and drift are noise of two sizes.
 */
vec3 turfed(vec3 c, float broad, float drift) {
  float green = smoothstep(0.1, 0.45, (c.g - max(c.r, c.b)) / max(c.g, 0.001));
  float dry = smoothstep(0.35, 0.8, broad * 0.6 + drift * 0.5);
  float clover = smoothstep(0.52, 0.72, drift * 0.8 + (1.0 - broad) * 0.25);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 calm = mix(vec3(l), c, 0.94) * vec3(1.02, 1.0, 0.9) / (1.0 + 1.35 * l);
  calm *= mix(vec3(0.66, 0.84, 0.8), vec3(1.42, 1.12, 0.76), dry) * mix(vec3(1.0), vec3(0.66, 0.84, 1.0), clover * 0.7);
  return mix(c * mix(vec3(0.82, 0.98, 0.9), vec3(1.42, 1.17, 0.78), dry), calm, green);
}
/**
 * How white this place is with frost. up is how far it faces the sky, and
 * patchy is noise from 0 to 1 that leaves some of the colour bare.
 */
float frostOn(float up, float patchy) {
  return smoothstep(0.12, 0.72, up) * 0.9 * smoothstep(-0.2, 0.24, uFrost * 0.86 - patchy);
}
/** Haze over a colour: warm toward a low sun, and none right at the lens. */
vec3 airOver(vec3 c, vec3 p) {
  vec3 ray = p - cameraPosition;
  float far = length(ray);
  float thick = smoothstep(uHazeAt.x, uHazeAt.y, far);
  float s = max(0.0, dot(ray, uSunDir) / max(far, 0.01));
  vec3 haze = uHaze + uSunHue * uHazeAt.z * (0.6 * pow(s, 6.0) + 0.7 * pow(s, 40.0));
  // The sun scatters in the air long before the haze closes.
  float near = uHazeAt.z * smoothstep(4.0, uHazeAt.y * 0.7, far) * 0.55;
  return mix(c, haze, max(thick, near * pow(s, 5.0)));
}
uniform vec4 uBeam[4];
uniform vec3 uBeamTo[4];
/** What the headlights of karts throw on a point with this normal. */
vec3 beamAt(vec3 p, vec3 n) {
  float sum = 0.0;
  for (int i = 0; i < 4; i++) {
    vec3 to = p - uBeam[i].xyz;
    float d = length(to);
    if (d > 32.0 || uBeam[i].w <= 0.0) continue;
    to /= max(d, 0.01);
    float ahead = dot(to, uBeamTo[i]), faces = 0.6 + 0.4 * max(0.0, -dot(n, to));
    float cone = smoothstep(0.8, 0.97, ahead);
    // Beside the beam its light is soft and wide, and some falls round the kart.
    float spill = 0.34 * smoothstep(0.1, 0.92, ahead) / (1.0 + d * 0.1) + 0.12 / (1.0 + d * d * 0.09);
    sum += uBeam[i].w * faces * (cone / (1.0 + d * 0.05) + spill) * (1.0 - smoothstep(12.0, 32.0, d));
  }
  return vec3(1.0, 0.86, 0.62) * sum * uNight;
}
uniform vec4 uFlare[4];
uniform vec3 uFlareHue[4];
uniform int uFlares;
/** What fires, flashes and flames of karts throw on a point. */
vec3 flareAt(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    if (i >= uFlares) break;
    vec3 to = uFlare[i].xyz - p;
    float d2 = dot(to, to), reach = uFlare[i].w;
    float k = max(0.0, 1.0 - d2 / (reach * reach));
    if (k > 0.0) sum += uFlareHue[i] * k * k * (0.35 + 0.65 * max(0.0, dot(n, to) / sqrt(d2 + 0.01)));
  }
  return sum;
}
#ifdef LAMPS
uniform sampler2D uLampHue, uLampAim;
uniform vec4 uLampBox;
/** Light that lamps and headlights throw here, and the way to the lamps. */
vec3 lampFrom(vec3 p, vec3 n, out vec3 to, out vec3 hot) {
  to = vec3(0.0, 1.0, 0.0);
  hot = vec3(0.0);
  vec3 beam = uFlares > 0 ? flareAt(p, n) : vec3(0.0);
  if (uLamps < 0.01) return beam;
  if (uNight > 0.01) beam += beamAt(p, n);
  vec2 q = (p.xz - uLampBox.xy) * uLampBox.zw;
  vec3 hue = texture2D(uLampHue, q).rgb;
  if (hue.r + hue.g + hue.b < 0.004) return beam;
  // aim: metres to the lamps in x and z, their height and their reach.
  vec4 aim = texture2D(uLampAim, q);
  float rise = aim.z - p.y;
  float gone = rise / max(aim.w, 1.0);
  to = normalize(vec3(aim.x, rise + 0.6, aim.y));
  hot = hue * max(0.0, 1.0 - gone * gone) * uLamps;
  // Where many lamps meet it is not brighter than day, and between them it
  // stays dark: a night is made of pools of light.
  float top = max(hot.r, max(hot.g, hot.b));
  hot *= 1.5 * top / (top + 0.45) / (1.0 + 0.5 * top);
  return beam + hot * (0.24 + 0.76 * max(0.0, dot(n, to)));
}
vec3 lampAt(vec3 p, vec3 n) {
  vec3 to, hot;
  return lampFrom(p, n, to, hot);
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
vec3 lampFrom(vec3 p, vec3 n, out vec3 to, out vec3 hot) {
  to = vec3(0.0, 1.0, 0.0);
  hot = vec3(0.0);
  return (uNight < 0.01 ? vec3(0.0) : beamAt(p, n)) + (uFlares > 0 ? flareAt(p, n) : vec3(0.0));
}
vec3 lampAt(vec3 p, vec3 n) {
  vec3 to, hot;
  return lampFrom(p, n, to, hot);
}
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
uniform highp sampler2DShadow uSunMap, uNearMap, uMidMap;
uniform mat4 uSunMat, uNearMat, uMidMat;
uniform float uNear, uMid, uSoft, uOpenOn;
uniform sampler2D uOpen, uGround;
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
/** 1 in full sun, 0 in the shadow of what stands still. */
float stillAt(vec3 p, vec3 n) {
  float side = clamp(dot(n, uSunDir), 0.0, 1.0);
  float open = 1.0;
  // Fine shadows close to the lens melt into the wide map farther off.
  float fine = 0.0;
  if (uMid > 0.0) {
    vec3 q = (uMidMat * vec4(p + n * (0.025 + 0.09 * (1.0 - side)), 1.0)).xyz;
    if (inside(q)) {
      vec2 rim = smoothstep(vec2(0.0), vec2(0.08), 0.5 - abs(q.xy - 0.5));
      fine = rim.x * rim.y;
      open = uSoft > 0.5 ? shade9(uMidMap, q) : shade4(uMidMap, q);
    }
  }
  if (fine < 1.0) {
    float wide = 1.0;
    vec3 q = (uSunMat * vec4(p + n * (0.1 + 0.3 * (1.0 - side)), 1.0)).xyz;
    if (inside(q)) wide = uSoft > 0.5 ? shade9(uSunMap, q) : shade4(uSunMap, q);
    open = mix(wide, open, fine);
  }
  return mix(1.0, open, uCast);
}
/** The same with the shadows of what moves. */
float sunAt(vec3 p, vec3 n) {
  float side = clamp(dot(n, uSunDir), 0.0, 1.0);
  float open = 1.0;
  if (uNear > 0.0 && open > 0.0) {
    vec3 q = (uNearMat * vec4(p + n * (0.03 + 0.07 * (1.0 - side)), 1.0)).xyz;
    if (inside(q)) {
      vec2 rim = smoothstep(vec2(0.0), vec2(0.12), 0.5 - abs(q.xy - 0.5));
      open *= mix(1.0, shade4(uNearMap, q), rim.x * rim.y * uNear);
    }
  }
  return stillAt(p, n) * mix(1.0, open, uCast);
}
/** Clouds that drift over the land. */
float cloudAt(vec2 p) {
  float c = texture2D(uNoise, p * 0.0034 + vec2(uTime * 0.004, uTime * 0.0017)).g;
  return 1.0 - 0.52 * smoothstep(0.5, 0.68, c) * uCast;
}
/** How much open sky a point sees: less at the foot of things. */
float openAt(vec3 p) {
  if (uOpenOn < 0.5) return 1.0;
  vec2 h = texture2D(uOpen, (p.xz - uOpenBox.xy) * uOpenBox.zw).rg - p.y;
  float close = max(0.0, h.x - 0.12);
  float wide = max(0.0, h.y - 0.4);
  return (1.0 - 0.42 * close / (close + 1.1)) * (1.0 - 0.3 * wide / (wide + 5.0));
}
uniform vec3 uAbove, uBelow, uAside;
uniform samplerCube uEnvA, uEnvB;
uniform float uEnvMix, uEnvOn, uEnvGain;
/** What a white, matt surface gives back under this open sky. */
vec3 ambientAt(vec3 n) {
  float up = 0.5 + 0.5 * n.y;
  vec2 side = normalize(uSunDir.xz + 1e-4);
  return mix(uBelow, uAbove, up) + uAside * dot(n.xz, side) * (0.4 + 0.6 * up);
}
/** Sunlight that the ground throws back up, in the colour of the ground. */
vec3 bounceAt(vec3 p, vec3 n, float sunlit) {
  if (uOpenOn < 0.5) return vec3(0.0);
  float down = clamp(0.62 - 0.62 * n.y, 0.0, 1.0);
  if (down < 0.02) return vec3(0.0);
  vec4 g = texture2D(uGround, (p.xz + n.xz * 1.8 - uOpenBox.xy) * uOpenBox.zw);
  float rise = max(0.0, p.y - g.a);
  // Under a roof the map shows the roof.
  float roof = smoothstep(1.0, 3.0, g.a - p.y);
  return mix(g.rgb, vec3(0.3), roof) * uSunHue * max(uSunDir.y, 0.2)
    * down * (0.68 - 0.4 * roof) / (1.0 + rise * 0.22) * mix(0.45, 1.0, sunlit);
}
#define ENV_AT
/** The surroundings of the lens in this direction. rough 0 is a mirror. */
vec3 envAt(vec3 d, float rough) {
  if (uEnvOn < 0.5) return mix(skyAt(d), mix(uEarth, uSky, 0.5 + 0.5 * d.y) * 0.8, rough * 0.8);
  float lod = rough * 4.0;
  vec3 a = textureLod(uEnvA, d, lod).rgb;
  if (uEnvMix > 0.0) a = mix(a, textureLod(uEnvB, d, lod).rgb, uEnvMix);
  return a;
}
/** Light from all round the lens on a matt surface that faces this way. */
vec3 roundAt(vec3 n) {
  if (uEnvOn < 0.5) return ambientAt(n);
  vec3 a = textureLod(uEnvA, n, 5.0).rgb;
  if (uEnvMix > 0.0) a = mix(a, textureLod(uEnvB, n, 5.0).rgb, uEnvMix);
  return a * uEnvGain;
}
/** The highlight of a light in this direction, for irradiance PI. */
vec3 glint(vec3 f0, float rough, vec3 n, vec3 view, vec3 to) {
  float nl = dot(n, to);
  if (nl <= 0.0) return vec3(0.0);
  vec3 h = normalize(view + to);
  float a = max(rough * rough, 0.0025);
  float nv = abs(dot(n, view)) + 1e-4;
  float nh = clamp(dot(n, h), 0.0, 1.0);
  float a2 = a * a;
  float d = nh * nh * (a2 - 1.0) + 1.0;
  float shape = a2 / (d * d) * 0.5 / mix(2.0 * nl * nv, nl + nv, a);
  vec3 f = f0 + (1.0 - f0) * pow(1.0 - clamp(dot(view, h), 0.0, 1.0), 5.0);
  return min(shape * nl, 60.0) * f;
}
vec3 glintAt(vec3 f0, float rough, vec3 n, vec3 view) {
  return glint(f0, rough, n, view, uSunDir) * uSunHue;
}
/** Share of the surroundings that a surface throws back, by angle. */
vec3 returned(vec3 f0, float rough, float nv) {
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  vec2 k = vec2(-1.04, 1.04) * a + r.zw;
  return f0 * k.x + k.y * clamp(50.0 * f0.g, 0.0, 1.0);
}
vec3 mirrorAt(vec3 f0, float rough, vec3 n, vec3 view) {
  float nv = clamp(dot(n, view), 0.0, 1.0);
  return envAt(reflect(-view, n), rough) * returned(f0, rough, nv);
}
/** Which part of all this light is ambient, for the alpha of solid things. */
float shareOf(vec3 ambient, vec3 all) {
  const vec3 k = vec3(0.3, 0.59, 0.11);
  return clamp(dot(ambient, k) / max(dot(all, k), 0.0001), 0.0, 1.0);
}
/** Sun and sky mirrored in a shiny coat. */
vec3 coatAt(vec3 n, vec3 view, float open, float tight) {
  float rough = clamp(sqrt(sqrt(2.0 / (tight + 2.0))), 0.05, 1.0);
  return mirrorAt(vec3(0.04), rough, n, view) + glintAt(vec3(0.04), rough, n, view) * open;
}
#else
float sunAt(vec3 p, vec3 n) { return 1.0; }
float cloudAt(vec2 p) { return 1.0; }
float openAt(vec3 p) { return 1.0; }
float shareOf(vec3 ambient, vec3 all) { return 1.0; }
#endif
`

/** The lights loop, with the sun held back by `sunlit`. */
export const LIT_LOOP = T.ShaderChunk.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  `getDirectionalLightInfo( directionalLight, directLight );
    directLight.color *= sunlit;`,
)

export const CALMED = `
/** Roughness that also covers bumps too small to see, or they would flash. */
float calmed(float rough, vec3 n) {
  vec3 x = dFdx(n), y = dFdy(n);
  float a = rough * rough;
  return sqrt(sqrt(min(1.0, a * a + min(0.5 * (dot(x, x) + dot(y, y)), 0.2))));
}
`

/** Mirrors for see-through things, which come too late for those of post.ts. */
export const SEEN = `
uniform sampler2D uPast;
uniform highp sampler2D uPastDeep;
uniform mat4 uPastMat;
uniform float uPastOn;
/** What the last picture shows along this ray, and how sure that is. */
vec4 seenAt(vec3 p, vec3 ray, float noise) {
  if (uPastOn < 0.5) return vec4(0.0);
  float t = (0.25 + distance(p, cameraPosition) * 0.012) * (1.0 + 0.5 * noise);
  float last = 0.0, hit = -1.0;
  vec4 q;
  vec2 at;
  for (int i = 0; i < 18; i++) {
    q = uPastMat * vec4(p + ray * t, 1.0);
    if (q.w < 0.3) break;
    at = q.xy / q.w * 0.5 + 0.5;
    if (any(lessThan(at, vec2(0.0))) || any(greaterThan(at, vec2(1.0)))) break;
    float behind = q.w - textureLod(uPastDeep, at, 0.0).r;
    if (behind > 0.0 && behind < 0.5 + (t - last) * 1.4) { hit = t; break; }
    last = t;
    t *= 1.38;
  }
  if (hit < 0.0) return vec4(0.0);
  float a = last, b = hit;
  for (int i = 0; i < 5; i++) {
    float m = (a + b) * 0.5;
    q = uPastMat * vec4(p + ray * m, 1.0);
    if (q.w > textureLod(uPastDeep, q.xy / q.w * 0.5 + 0.5, 0.0).r) b = m;
    else a = m;
  }
  q = uPastMat * vec4(p + ray * b, 1.0);
  at = q.xy / q.w * 0.5 + 0.5;
  vec2 rim = smoothstep(vec2(0.0), vec2(0.1), 0.5 - abs(at - 0.5));
  vec3 c = max(textureLod(uPast, at, 0.0).rgb, 0.0);
  c = mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThan(c, vec3(0.04045))));
  return vec4(min(c, vec3(8.0)), rim.x * rim.y);
}`
