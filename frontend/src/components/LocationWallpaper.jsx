import { useEffect, useRef } from 'react';
import {
  WebGLRenderer, Scene, Camera, OrthographicCamera, Mesh, Group, Points, PlaneGeometry, RingGeometry,
  ShapeGeometry, Shape, Path, BufferGeometry, BufferAttribute, ShaderMaterial, TextureLoader,
  Vector2, Vector4, LinearFilter, NoColorSpace, LinearSRGBColorSpace, AdditiveBlending, DynamicDrawUsage,
  DoubleSide,
} from 'three';

/**
 * Location Finds wallpaper, drawn with three.js: a night city map in the
 * site's espresso and champagne-gold tones fills the page background with
 * depth parallax, a slow "breathing" zoom that deepens as you scroll, and
 * the glowing gold route gently breathing.
 *
 * With a `map` (the route and destination on the picture), it comes alive:
 * a flat map pin stands at the destination over soft rings, a light runs
 * along the route and the pin bounces when it arrives. The pointer carries a
 * warm torch-light across the dark map; hovering the pin lifts it and leans
 * it toward you, clicking it makes it hop and sends the light again, and
 * clicking anywhere else on the map drops a pin of your own
 * with a ripple. The wallpaper itself never takes pointer events, so the
 * page above it works exactly as before.
 *
 * Only decoration: a CSS copy of the picture sits underneath, so the page
 * looks the same when WebGL is unavailable, and with reduced motion a single
 * still frame is drawn.
 */

const MAX_RIPPLES = 4;
const MAX_DROPS = 4;
const TRAIL = 56;

const PHOTO_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const PHOTO_FRAGMENT = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform vec2 uImg;
  uniform vec2 uFocus;       // which point of the picture the crop centres on
  uniform vec2 uMouse;
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uPointer;     // smoothed pointer, in screen uv (0..1, y up)
  uniform float uHover;      // 0..1, fades in while the pointer is over the picture
  uniform vec4 uRipples[4];  // xy: centre, z: start time, w: strength (0 = unused)
  varying vec2 vUv;

  const float RIPPLE_LIFE = 2.4;

  void main() {
    vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
    vec2 st = vUv;

    // Ripples from clicks and taps: a soft ring of displacement and light.
    vec2 rippleOffset = vec2(0.0);
    float rippleLight = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 r = uRipples[i];
      float t = uTime - r.z;
      if (r.w <= 0.0 || t < 0.0 || t > RIPPLE_LIFE) continue;
      vec2 d = (st - r.xy) * aspect;
      float x = length(d) - t * 0.55;
      float env = exp(-x * x * 90.0) * (1.0 - t / RIPPLE_LIFE) * r.w;
      float wave = sin(x * 48.0) * env;
      rippleOffset += normalize(d + 1e-5) / aspect * wave * 0.012;
      rippleLight += max(wave, 0.0);
    }

    vec2 toP = (st - uPointer) * aspect;

    // Depth parallax: the near (bottom) part of the map moves more.
    float depth = 1.0 - vUv.y;
    vec2 parallax = uMouse * vec2(0.009 + 0.012 * depth, 0.007 + 0.006 * depth);

    // background-size: cover, centred on uFocus.
    float rs = uRes.x / uRes.y;
    float ri = uImg.x / uImg.y;
    vec2 scale = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);
    float zoom = 1.07 + 0.012 * sin(uTime * 0.18) + uScroll * 0.08;
    vec2 uv = (st + rippleOffset - 0.5) * scale / zoom + uFocus + parallax;

    vec2 fringe = rippleOffset * 0.35;
    vec3 col = vec3(
      texture2D(uTex, uv + fringe).r,
      texture2D(uTex, uv).g,
      texture2D(uTex, uv - fringe).b
    );

    // The gold route (the brightest warm pixels) breathes softly.
    float route = smoothstep(0.38, 0.75, col.r) * smoothstep(0.05, 0.25, col.r - col.b);
    col += vec3(0.95, 0.76, 0.42) * route * (0.03 + 0.03 * sin(uTime * 1.4));

    // A warm torch-light that follows the pointer and lifts the dark streets.
    float torch = exp(-dot(toP, toP) * 5.0) * uHover;
    col = col * (1.0 + torch * 0.6) + vec3(0.95, 0.84, 0.62) * torch * 0.025;
    col += vec3(0.98, 0.9, 0.72) * rippleLight * 0.14;

    // Gentle vignette.
    float v = smoothstep(1.15, 0.35, length((vUv - 0.5) * vec2(1.1, 1.3)));
    col *= mix(0.62, 1.0, v);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// The map pins: flat, a single soft colour.
const PIN_VERTEX = /* glsl */ `
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const PIN_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    gl_FragColor = vec4(uColor, uOpacity);
  }
`;

// Flat glows: the rings on the ground and the soft pool of light under a pin.
const GLOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const RING_FRAGMENT = /* glsl */ `
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    gl_FragColor = vec4(0.96, 0.85, 0.6, uAlpha);
  }
`;
const POOL_FRAGMENT = /* glsl */ `
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.0, d);
    gl_FragColor = vec4(0.92, 0.76, 0.46, a * a * uAlpha);
  }
`;

// The light running along the route: a bright head and a fading tail.
const TRAIL_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio;
  }
`;
const TRAIL_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  void main() {
    if (vAlpha <= 0.002) discard;
    float r = length(gl_PointCoord * 2.0 - 1.0);
    if (r > 1.0) discard;
    float core = exp(-r * r * 10.0);
    float glow = smoothstep(1.0, 0.0, r);
    vec3 col = mix(vec3(0.9, 0.72, 0.4), vec3(1.0, 0.97, 0.9), core);
    gl_FragColor = vec4(col, (glow * 0.25 + core * 0.7) * vAlpha);
  }
`;

// A flat map pin standing on its tip at the origin, one unit tall: straight
// sides up to the tangent of a round head, with a round hole in the head.
function pinShape() {
  const c = 0.68;
  const R = 0.32;
  const L = Math.sqrt(c * c - R * R);
  const tx = (L * R) / c;
  const ty = (L * L) / c;
  const a0 = Math.atan2(ty - c, tx);
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.lineTo(tx, ty);
  shape.absarc(0, c, R, a0, Math.PI - a0, false);
  shape.lineTo(0, 0);
  const hole = new Path();
  hole.absarc(0, c, 0.13, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return shape;
}

const easeOutBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

export default function LocationWallpaper({ src, map }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch {
      return undefined; // no WebGL: the CSS picture underneath stays
    }
    // The picture's sRGB values are passed straight through.
    renderer.outputColorSpace = LinearSRGBColorSpace;
    renderer.autoClear = false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    const canvas = renderer.domElement;
    canvas.className = 'lf-wallpaper__canvas';
    host.appendChild(canvas);

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const disposables = [];
    const keep = (thing) => { disposables.push(thing); return thing; };

    // --- The picture ---
    const scene = new Scene();
    const camera = new Camera();
    const u = {
      uTex: { value: null },
      uRes: { value: new Vector2(1, 1) },
      uImg: { value: new Vector2(1556, 1011) },
      uFocus: { value: new Vector2(0.5, 0.5) },
      uMouse: { value: new Vector2() },
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uPointer: { value: new Vector2(0.62, 0.45) },
      uHover: { value: 0 },
      uRipples: { value: Array.from({ length: MAX_RIPPLES }, () => new Vector4()) },
    };
    let nextRipple = 0;
    const addRipple = (x, y, strength = 1) => {
      u.uRipples.value[nextRipple].set(x, y, u.uTime.value, strength);
      nextRipple = (nextRipple + 1) % MAX_RIPPLES;
    };
    scene.add(new Mesh(
      keep(new PlaneGeometry(2, 2)),
      keep(new ShaderMaterial({ uniforms: u, vertexShader: PHOTO_VERTEX, fragmentShader: PHOTO_FRAGMENT, depthTest: false })),
    ));

    // Picture point (x, y from the top left, 0..1) <-> screen point (px, y up).
    let pinPx = 80;
    const view = () => {
      const w = u.uRes.value.x;
      const h = u.uRes.value.y;
      const rs = w / h;
      const ri = u.uImg.value.x / u.uImg.value.y;
      return {
        w, h,
        sx: rs > ri ? 1 : rs / ri,
        sy: rs > ri ? ri / rs : 1,
        zoom: 1.07 + 0.012 * Math.sin(u.uTime.value * 0.18) + u.uScroll.value * 0.08,
      };
    };
    const parallaxAt = (sty) => {
      const depth = 1 - sty;
      return [u.uMouse.value.x * (0.009 + 0.012 * depth), u.uMouse.value.y * (0.007 + 0.006 * depth)];
    };
    const toScreen = (px, py, v = view()) => {
      const tx = px;
      const ty = 1 - py;
      let st = [0.5, 0.5];
      for (let i = 0; i < 2; i++) {
        const [ox, oy] = parallaxAt(st[1]);
        st = [((tx - u.uFocus.value.x - ox) * v.zoom) / v.sx + 0.5, ((ty - u.uFocus.value.y - oy) * v.zoom) / v.sy + 0.5];
      }
      return [st[0] * v.w, st[1] * v.h];
    };
    const toPicture = (stx, sty, v = view()) => {
      const [ox, oy] = parallaxAt(sty);
      const tx = ((stx - 0.5) * v.sx) / v.zoom + u.uFocus.value.x + ox;
      const ty = ((sty - 0.5) * v.sy) / v.zoom + u.uFocus.value.y + oy;
      return [tx, 1 - ty];
    };

    // --- The map: pin, rings, the light along the route, dropped pins ---
    const overlay = new Scene();
    const ortho = new OrthographicCamera(0, 1, 1, 0, -2000, 2000);
    const pinGeometry = keep(new ShapeGeometry(pinShape(), 32));
    const ringGeometry = keep(new RingGeometry(0.93, 1, 72));
    const poolGeometry = keep(new PlaneGeometry(1, 1));

    const pinMaterial = (color) => keep(new ShaderMaterial({
      uniforms: { uColor: { value: color }, uOpacity: { value: 1 } },
      vertexShader: PIN_VERTEX,
      fragmentShader: PIN_FRAGMENT,
      transparent: true,
    }));
    const glowMaterial = (fragment) => keep(new ShaderMaterial({
      uniforms: { uAlpha: { value: 0 } },
      vertexShader: GLOW_VERTEX,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    }));
    const makePin = (bodyColor) => {
      const group = new Group();
      const body = new Mesh(pinGeometry, pinMaterial(bodyColor));
      group.add(body);
      group.userData.materials = [body.material];
      return group;
    };
    const makeRing = () => {
      const ring = new Mesh(ringGeometry, glowMaterial(RING_FRAGMENT));
      ring.renderOrder = -1;
      overlay.add(ring);
      return ring;
    };
    const makePool = () => {
      const pool = new Mesh(poolGeometry, glowMaterial(POOL_FRAGMENT));
      pool.renderOrder = -2;
      overlay.add(pool);
      return pool;
    };

    const routeLength = [];
    let totalLength = 0;
    const route = map?.route || [];
    for (let i = 0; i < route.length; i++) {
      if (i > 0) totalLength += Math.hypot(route[i][0] - route[i - 1][0], (route[i][1] - route[i - 1][1]) * (u.uImg.value.y / u.uImg.value.x));
      routeLength.push(totalLength);
    }
    const routeAt = (s) => {
      const d = Math.min(1, Math.max(0, s)) * totalLength;
      let i = 1;
      while (i < route.length - 1 && routeLength[i] < d) i++;
      const span = routeLength[i] - routeLength[i - 1] || 1;
      const t = (d - routeLength[i - 1]) / span;
      return [route[i - 1][0] + (route[i][0] - route[i - 1][0]) * t, route[i - 1][1] + (route[i][1] - route[i - 1][1]) * t];
    };

    let pin = null;
    let pinPool = null;
    const pinRings = [];
    let trail = null;
    const trailPositions = new Float32Array(TRAIL * 3);
    const trailSizes = new Float32Array(TRAIL);
    const trailAlphas = new Float32Array(TRAIL);
    const drops = [];
    if (map?.pin) {
      pin = makePin([0.93, 0.88, 0.79]);
      overlay.add(pin);
      pinPool = makePool();
      for (let i = 0; i < 3; i++) pinRings.push(makeRing());
      for (let i = 0; i < MAX_DROPS; i++) {
        const group = makePin([0.8, 0.69, 0.5]);
        group.visible = false;
        overlay.add(group);
        drops.push({ group, ring: makeRing(), pool: makePool(), x: 0, y: 0, born: -99 });
      }
    }
    if (route.length > 1) {
      const geometry = keep(new BufferGeometry());
      const attr = (array, size) => new BufferAttribute(array, size).setUsage(DynamicDrawUsage);
      geometry.setAttribute('position', attr(trailPositions, 3));
      geometry.setAttribute('aSize', attr(trailSizes, 1));
      geometry.setAttribute('aAlpha', attr(trailAlphas, 1));
      trail = new Points(geometry, keep(new ShaderMaterial({
        uniforms: { uPixelRatio: { value: renderer.getPixelRatio() } },
        vertexShader: TRAIL_VERTEX,
        fragmentShader: TRAIL_FRAGMENT,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: AdditiveBlending,
      })));
      trail.frustumCulled = false;
      trail.renderOrder = 1;
      overlay.add(trail);
    }

    // Animation state for the main pin.
    const RUN = 4.6;    // seconds for the light to travel the route
    const REST = 1.6;   // pause before it sets off again
    let runStart = 1.2;
    let landedAt = -99; // when the light last reached the pin
    let clickedAt = -99; // when the pin was last clicked
    let hoverPin = 0;
    let lean = 0;

    const layout = () => {
      const v = view();
      pinPx = Math.min(118, Math.max(46, v.h * 0.14));
      // Narrow (phone) crops: slide the picture so the pin stays in view.
      if (map?.pin) {
        const hx = (0.5 * v.sx) / 1.07;
        const hy = (0.5 * v.sy) / 1.07;
        const px = map.pin[0];
        const py = 1 - map.pin[1];
        u.uFocus.value.set(
          Math.min(1 - hx, Math.max(hx, Math.min(px + hx * 0.62, Math.max(px - hx * 0.62, 0.5)))),
          Math.min(1 - hy, Math.max(hy, Math.min(py + hy * 0.62, Math.max(py - hy * 0.62, 0.5)))),
        );
      }
      ortho.left = 0;
      ortho.right = v.w;
      ortho.top = v.h;
      ortho.bottom = 0;
      ortho.updateProjectionMatrix();
    };

    const placePin = (group, x, y, size, lift, tilt, squash) => {
      group.position.set(x, y + lift, 0);
      group.scale.set(size * (2 - squash), size * squash, size);
      group.rotation.set(0, 0, tilt);
    };
    const placeGlow = (mesh, x, y, radius, alpha, flat = 0.38) => {
      mesh.position.set(x, y, -500);
      mesh.scale.set(radius, radius * flat, 1);
      mesh.material.uniforms.uAlpha.value = alpha;
    };

    const stepOverlay = (time) => {
      if (!pin) return;
      const v = view();
      const [x, y] = toScreen(map.pin[0], map.pin[1], v);

      // The light along the route; the pin bounces when it arrives.
      let s = (time - runStart) / RUN;
      if (s > 1 + REST / RUN) { runStart = time; s = 0; }
      if (s >= 1 && landedAt < runStart) landedAt = time;
      if (trail) {
        for (let i = 0; i < TRAIL; i++) {
          const k = s - i * 0.0019;
          const visible = k > 0 && k < 1 && !reduceMotion;
          const [px, py] = routeAt(k);
          const [sxp, syp] = toScreen(px, py, v);
          trailPositions[i * 3] = sxp;
          trailPositions[i * 3 + 1] = syp;
          trailSizes[i] = (i === 0 ? 34 : 8 + 18 * (1 - i / TRAIL)) * (pinPx / 100);
          const edge = Math.min(1, k * 12, (1 - k) * 8);
          trailAlphas[i] = visible ? (i === 0 ? 1 : 0.35 * (1 - i / TRAIL) ** 1.5) * edge : 0;
        }
        for (const name of ['position', 'aSize', 'aAlpha']) trail.geometry.getAttribute(name).needsUpdate = true;
      }

      // Main pin: floats, leans toward a nearby pointer, lifts on hover and
      // bounces on arrival or when clicked.
      const bounceT = Math.min(time - landedAt, time - clickedAt);
      const bounce = bounceT < 0.9 ? Math.sin(Math.min(1, bounceT / 0.9) * Math.PI) * (1 - bounceT / 0.9) : 0;
      const squash = bounceT < 0.15 ? 1 - Math.sin((bounceT / 0.15) * Math.PI) * 0.12 : 1;
      const float = reduceMotion ? 0 : Math.sin(time * 1.9) * pinPx * 0.05;
      const lift = pinPx * (0.06 + 0.12 * hoverPin) + float + bounce * pinPx * 0.35;
      placePin(pin, x, y, pinPx, lift, lean, squash);

      // Rings spread on the ground around the tip; faster while hovered.
      const period = 2.6 - hoverPin * 1.2;
      pinRings.forEach((ring, i) => {
        const t = ((time / period + i / pinRings.length) % 1);
        placeGlow(ring, x, y, pinPx * (0.25 + t * 0.95), reduceMotion ? 0 : (1 - t) ** 1.8 * 0.35);
      });
      const arrive = Math.max(0, 1 - (time - landedAt) / 1.2);
      placeGlow(pinPool, x, y, pinPx * (1.3 - lift / (pinPx * 1.6)), 0.22 + arrive * 0.25 + hoverPin * 0.1, 0.42);

      // Pins dropped by the visitor: fall, settle, then fade away.
      for (const drop of drops) {
        const age = time - drop.born;
        const alive = age >= 0 && age < 6;
        drop.group.visible = alive;
        if (!alive) {
          drop.ring.material.uniforms.uAlpha.value = 0;
          drop.pool.material.uniforms.uAlpha.value = 0;
          continue;
        }
        const [dx, dy] = toScreen(drop.x, drop.y, v);
        const size = pinPx * 0.55;
        const fall = Math.min(1, age / 0.55);
        const drop1 = (1 - easeOutBack(fall)) * pinPx * 1.4;
        const fade = age > 5.3 ? 1 - (age - 5.3) / 0.7 : 1;
        const landed = age - 0.5;
        const dSquash = landed > 0 && landed < 0.15 ? 1 - Math.sin((landed / 0.15) * Math.PI) * 0.15 : 1;
        placePin(drop.group, dx, dy, size * Math.max(0.01, fade), drop1 + Math.sin(time * 2.1 + drop.born) * size * 0.04, 0, dSquash);
        for (const m of drop.group.userData.materials) m.uniforms.uOpacity.value = Math.min(1, fall * 3) * fade;
        const rt = Math.max(0, landed) / 1.1;
        placeGlow(drop.ring, dx, dy, size * (0.3 + Math.min(1, rt) * 1.3), landed > 0 && rt < 1 ? (1 - rt) * 0.4 : 0);
        placeGlow(drop.pool, dx, dy, size * 1.2, 0.2 * Math.min(1, fall) * fade, 0.42);
      }
    };

    let ready = false;
    const draw = () => {
      if (!ready) return;
      stepOverlay(u.uTime.value);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.clearDepth();
      renderer.render(overlay, ortho);
    };

    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      u.uRes.value.set(width, height);
      layout();
      draw();
    };

    const texture = new TextureLoader().load(src, (tex) => {
      u.uImg.value.set(tex.image.width, tex.image.height);
      ready = true;
      resize();
      host.classList.add('lf-wallpaper--live');
    });
    texture.colorSpace = NoColorSpace;
    texture.minFilter = LinearFilter;
    texture.generateMipmaps = false;
    u.uTex.value = texture;

    // --- Pointer ---
    const target = new Vector2();
    const pointerTarget = new Vector2(0.62, 0.45);
    let hoverTarget = 0;

    // Where the pointer is on the picture (screen uv, y up), or null when
    // it's off the picture or over the page's own content.
    const photoPoint = (e, forClick = false) => {
      const rect = host.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1 - (e.clientY - rect.top) / rect.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return null;
      if (e.target instanceof Element) {
        if (e.target.closest('.lf-sheet')) return null;
        if (forClick && e.target.closest('a, button, input, select, textarea, label, .lf-hero > *')) return null;
      }
      return [x, y];
    };
    // Is a screen point (px, y up) on the main pin?
    const onPin = (sx, sy) => {
      if (!pin) return false;
      const headX = pin.position.x;
      const headY = pin.position.y + pinPx * 0.62;
      return Math.hypot(sx - headX, (sy - headY) * 0.8) < pinPx * 0.55;
    };

    let pinHoverTarget = 0;
    let leanTarget = 0;
    const onPointer = (e) => {
      const rect = host.getBoundingClientRect();
      target.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -(((e.clientY - rect.top) / rect.height) * 2 - 1));
      const point = photoPoint(e);
      hoverTarget = point ? 1 : 0;
      if (point) {
        pointerTarget.set(point[0], point[1]);
        const sx = point[0] * u.uRes.value.x;
        const sy = point[1] * u.uRes.value.y;
        pinHoverTarget = onPin(sx, sy) ? 1 : 0;
        // Lean toward the pointer when it's near.
        if (pin) {
          const dx = sx - pin.position.x;
          const near = Math.max(0, 1 - Math.hypot(dx, sy - pin.position.y) / (pinPx * 3));
          leanTarget = -Math.max(-1, Math.min(1, dx / (pinPx * 2))) * 0.22 * near;
        }
      } else {
        pinHoverTarget = 0;
        leanTarget = 0;
      }
    };
    let nextDrop = 0;
    const onDown = (e) => {
      const point = photoPoint(e, true);
      if (!point) return;
      addRipple(point[0], point[1]);
      if (!pin) return;
      const sx = point[0] * u.uRes.value.x;
      const sy = point[1] * u.uRes.value.y;
      if (onPin(sx, sy)) {
        // Make the pin hop and send the light along the route again.
        clickedAt = u.uTime.value;
        runStart = u.uTime.value;
        return;
      }
      const [px, py] = toPicture(point[0], point[1]);
      const drop = drops[nextDrop];
      nextDrop = (nextDrop + 1) % MAX_DROPS;
      drop.x = px;
      drop.y = py;
      drop.born = u.uTime.value;
    };
    const onLeave = () => { target.set(0, 0); hoverTarget = 0; pinHoverTarget = 0; leanTarget = 0; };
    const scrollProgress = () => Math.min(1, Math.max(0, window.scrollY / window.innerHeight));

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let frame = 0;
    const start = performance.now();
    let helloAt = -1;
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      if (document.hidden || !ready) return;
      u.uTime.value = (now - start) / 1000;
      u.uMouse.value.lerp(target, 0.05);
      u.uScroll.value += (scrollProgress() - u.uScroll.value) * 0.08;

      // Pointer and hover, eased so the torch-light glides behind the cursor.
      u.uPointer.value.lerp(pointerTarget, 0.14);
      u.uHover.value += (hoverTarget - u.uHover.value) * 0.06;
      hoverPin += (pinHoverTarget - hoverPin) * 0.12;
      lean += (leanTarget - lean) * 0.08;

      // One soft ripple from the pin shortly after the map appears.
      if (helloAt < 0) helloAt = u.uTime.value + 1.2;
      else if (helloAt > 0 && u.uTime.value >= helloAt) {
        if (pin) {
          const [hx, hy] = toScreen(map.pin[0], map.pin[1]);
          addRipple(hx / u.uRes.value.x, hy / u.uRes.value.y, 0.6);
        }
        helloAt = 0;
      }
      draw();
    };

    if (reduceMotion) {
      window.addEventListener('scroll', draw, { passive: true });
    } else {
      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('pointerdown', onDown, { passive: true });
      document.addEventListener('pointerleave', onLeave);
      frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', draw);
      for (const thing of disposables) thing.dispose();
      texture.dispose();
      renderer.dispose();
      canvas.remove();
    };
    // The map description is fixed for a page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  return <div className="lf-wallpaper__scene" ref={hostRef} />;
}
