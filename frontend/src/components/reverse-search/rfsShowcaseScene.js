import {
  WebGLRenderer, Scene, Camera, Mesh, PlaneGeometry, ShaderMaterial, TextureLoader, Vector2, LinearFilter,
  NoColorSpace, LinearSRGBColorSpace,
} from 'three';

/**
 * The three.js part of RfsShowcase, loaded on demand so three.js stays out of
 * the main bundle. Draws the photo with a magnifying lens that follows the
 * pointer (drifting on its own when idle), a scan line that speeds up while
 * `busyRef.current` is true, and tilts `card` towards the pointer through the
 * --rx / --ry custom properties. Returns a cleanup function, or null when
 * WebGL is unavailable (the plain <img> then stays).
 */

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform vec2 uLens;
  uniform float uLensOn;
  uniform float uScan;
  uniform float uBusy;
  varying vec2 vUv;

  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 d = (vUv - uLens) * vec2(aspect, 1.0);
    float dist = length(d);
    float radius = 0.2;

    float inside = (1.0 - smoothstep(radius - 0.006, radius + 0.006, dist)) * uLensOn;
    vec2 magnified = uLens + (vUv - uLens) / 1.6;
    vec3 col = mix(texture2D(uTex, vUv).rgb, texture2D(uTex, magnified).rgb, inside);

    // Outside the lens the photo softens a little so the lens stands out.
    float grey = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, mix(vec3(grey), col, 0.75) * 0.9, (1.0 - inside) * uLensOn * 0.45);

    // Gold ring with a light inner glow.
    float ring = exp(-pow((dist - radius) * 70.0, 2.0)) * uLensOn;
    col += vec3(0.86, 0.69, 0.4) * ring;
    col += vec3(1.0, 0.9, 0.7) * inside * 0.04;

    // Scan line moving down with a soft trail.
    float line = uScan - (1.0 - vUv.y);
    float beam = exp(-line * line * 6000.0);
    float trail = line > 0.0 ? exp(-line * 14.0) * 0.14 : 0.0;
    col += vec3(0.98, 0.8, 0.5) * (beam * 0.6 + trail) * mix(0.45, 1.0, uBusy);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function startShowcaseScene({ host, card, src, busyRef, liveClass }) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.className = 'rfs-showcase__canvas';
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new Camera();
  const uniforms = {
    uTex: { value: null },
    uRes: { value: new Vector2(1, 1) },
    uLens: { value: new Vector2(0.5, 0.55) },
    uLensOn: { value: 0 },
    uScan: { value: -0.2 },
    uBusy: { value: 0 },
  };
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, depthTest: false }),
  );
  scene.add(mesh);

  let ready = false;
  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    uniforms.uRes.value.set(width, height);
  };
  const texture = new TextureLoader().load(src, () => {
    ready = true;
    resize();
    card.classList.add(liveClass);
  });
  texture.colorSpace = NoColorSpace;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  uniforms.uTex.value = texture;

  const observer = new ResizeObserver(resize);
  observer.observe(host);

  // Lens position over the photo, and tilt while the pointer is near it.
  const lensTarget = new Vector2(0.5, 0.55);
  const tilt = new Vector2();
  const tiltTarget = new Vector2();
  let over = false;
  let lastMove = 0;
  const onPointer = (e) => {
    const rect = host.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    over = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    if (over) lensTarget.set(x, 1 - y);
    const near = x > -1 && x < 2 && y > -0.5 && y < 1.5;
    tiltTarget.set(near ? Math.max(-1, Math.min(1, x * 2 - 1)) : 0, near ? Math.max(-1, Math.min(1, y * 2 - 1)) : 0);
    lastMove = performance.now();
  };
  const onLeave = () => { over = false; tiltTarget.set(0, 0); };
  window.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  // Only animate while on screen.
  let visible = true;
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  io.observe(host);

  let frame = 0;
  let last = performance.now();
  const start = last;
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (document.hidden || !ready || !visible) return;
    const t = (now - start) / 1000;

    const idle = !over || now - lastMove > 3500;
    if (idle) lensTarget.set(0.5 + Math.sin(t * 0.35) * 0.28, 0.5 + Math.sin(t * 0.5 + 1.3) * 0.3);
    uniforms.uLens.value.lerp(lensTarget, idle ? 0.025 : 0.16);
    const lensGoal = finePointer && !idle ? 1 : 0.85;
    uniforms.uLensOn.value += (lensGoal - uniforms.uLensOn.value) * 0.06;

    uniforms.uBusy.value += ((busyRef.current ? 1 : 0) - uniforms.uBusy.value) * 0.06;
    uniforms.uScan.value += dt * (0.12 + uniforms.uBusy.value * 0.6);
    if (uniforms.uScan.value > 1.3) uniforms.uScan.value = -0.3;

    tilt.lerp(tiltTarget, 0.08);
    card.style.setProperty('--rx', `${(-tilt.y * 7).toFixed(2)}deg`);
    card.style.setProperty('--ry', `${(tilt.x * 9).toFixed(2)}deg`);

    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    io.disconnect();
    window.removeEventListener('pointermove', onPointer);
    document.removeEventListener('pointerleave', onLeave);
    mesh.geometry.dispose();
    mesh.material.dispose();
    texture.dispose();
    renderer.dispose();
    canvas.remove();
  };
}
