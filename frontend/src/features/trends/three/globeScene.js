import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial,
  Mesh, SphereGeometry, MeshBasicMaterial, Vector3, QuadraticBezierCurve3, Line, LineBasicMaterial, Color,
  AdditiveBlending, Quaternion, Raycaster, Vector2, RingGeometry, DoubleSide,
} from 'three';
import { MASK_BASE64, MASK_HEIGHT, MASK_WIDTH } from './landMask';

/**
 * Dotted globe for Fashion Standard Analytics. Land is drawn from a Natural
 * Earth land mask; each profiled place is a marker with an HTML label that
 * the caller positions (labels[slug] elements are moved here each frame).
 *
 * places: [{ slug, name, lat, lon }]
 * Returns { focus(slug), setSelection(slugs), dispose() } or null without WebGL.
 */

const R = 5;

function latLonToVec(lat, lon, r = R) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

function decodeMask() {
  const bin = atob(MASK_BASE64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  const rowBytes = Math.ceil(MASK_WIDTH / 8);
  return (x, y) => {
    const byte = bytes[y * rowBytes + (x >> 3)];
    return (byte >> (7 - (x & 7))) & 1;
  };
}

export default function startGlobe({ host, places, labels, onSelect, onHover }) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.className = 'tt-globe__canvas';
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0, 17);

  const globe = new Group();
  scene.add(globe);

  // Dark core so back-facing dots are hidden.
  globe.add(new Mesh(new SphereGeometry(R * 0.985, 64, 64), new MeshBasicMaterial({ color: 0x120f0d })));

  // Land dots on a Fibonacci sphere, kept where the mask says land.
  const isLand = decodeMask();
  const N = 26000;
  const positions = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i += 1) {
    const y = 1 - (i / (N - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = golden * i;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    const lat = (Math.asin(y) * 180) / Math.PI;
    const lon = ((Math.atan2(z, -x) * 180) / Math.PI) - 180;
    const lonN = ((lon + 540) % 360) - 180;
    const mx = Math.min(MASK_WIDTH - 1, Math.floor(((lonN + 180) / 360) * MASK_WIDTH));
    const my = Math.min(MASK_HEIGHT - 1, Math.floor(((90 - lat) / 180) * MASK_HEIGHT));
    if (isLand(mx, my)) positions.push(x * R, y * R, z * R);
  }
  const dotGeo = new BufferGeometry();
  dotGeo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  globe.add(new Points(dotGeo, new PointsMaterial({ color: 0xb6aa95, size: 0.045, transparent: true, opacity: 0.75, sizeAttenuation: true })));

  // Atmosphere halo.
  const halo = new Mesh(new SphereGeometry(R * 1.12, 48, 48), new MeshBasicMaterial({
    color: 0xe6d6b8, transparent: true, opacity: 0.05, side: DoubleSide, blending: AdditiveBlending, depthWrite: false,
  }));
  scene.add(halo);

  // Markers.
  const markers = new Map();
  const markerMeshes = [];
  places.forEach((p) => {
    const pos = latLonToVec(p.lat, p.lon, R * 1.005);
    const dot = new Mesh(new SphereGeometry(0.09, 16, 16), new MeshBasicMaterial({ color: 0xe6d6b8 }));
    dot.position.copy(pos);
    dot.userData.slug = p.slug;
    const ring = new Mesh(new RingGeometry(0.14, 0.2, 32), new MeshBasicMaterial({ color: 0xe6d6b8, transparent: true, opacity: 0.6, side: DoubleSide }));
    ring.position.copy(pos);
    ring.lookAt(pos.clone().multiplyScalar(2));
    globe.add(dot, ring);
    markers.set(p.slug, { dot, ring, pos, place: p });
    markerMeshes.push(dot);
  });

  // Arcs between selected places.
  const arcs = new Group();
  globe.add(arcs);
  function setSelection(slugs) {
    arcs.clear();
    markers.forEach(({ dot, ring }, slug) => {
      const on = slugs.includes(slug);
      dot.material.color = new Color(on ? 0xc98b6b : 0xe6d6b8);
      ring.material.color = new Color(on ? 0xc98b6b : 0xe6d6b8);
      ring.scale.setScalar(on ? 1.6 : 1);
    });
    for (let i = 0; i < slugs.length - 1; i += 1) {
      const a = markers.get(slugs[i]);
      const b = markers.get(slugs[i + 1]);
      if (!a || !b) continue;
      const mid = a.pos.clone().add(b.pos).multiplyScalar(0.5);
      const lift = 1 + a.pos.distanceTo(b.pos) / (R * 2.2);
      mid.normalize().multiplyScalar(R * lift);
      const curve = new QuadraticBezierCurve3(a.pos, mid, b.pos);
      const geo = new BufferGeometry().setFromPoints(curve.getPoints(64));
      arcs.add(new Line(geo, new LineBasicMaterial({ color: 0xc98b6b, transparent: true, opacity: 0.9 })));
    }
  }

  // Rotation: drag to spin; idle auto-rotation; focus() eases a place to the front.
  const target = new Quaternion();
  let autoRotate = true;
  let dragging = false;
  let last = { x: 0, y: 0 };
  let velocity = { x: 0, y: 0.0012 };
  let focusing = false;

  function focus(slug) {
    const m = markers.get(slug);
    if (!m) return;
    const from = m.pos.clone().normalize();
    const to = new Vector3(0, 0.12, 1).normalize();
    // Rotation that brings the marker (in globe-local space) to face the camera.
    target.setFromUnitVectors(from, to);
    focusing = true;
    autoRotate = false;
    velocity = { x: 0, y: 0 };
  }

  const onDown = (e) => { dragging = true; focusing = false; autoRotate = false; last = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture?.(e.pointerId); };
  const onUp = () => { dragging = false; };
  const raycaster = new Raycaster();
  const pointer = new Vector2(9, 9);
  let hovered = null;
  const onMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    if (!dragging) return;
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    last = { x: e.clientX, y: e.clientY };
    velocity = { x: dy * 0.004, y: dx * 0.004 };
    globe.rotation.y += velocity.y;
    globe.rotation.x = Math.max(-0.9, Math.min(0.9, globe.rotation.x + velocity.x));
  };
  let downAt = 0;
  const onPointerDown = (e) => { downAt = performance.now(); onDown(e); };
  const onClick = () => { if (hovered && performance.now() - downAt < 300) onSelect?.(hovered); };
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('pointerleave', () => { pointer.set(9, 9); });

  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = width < 640 ? 21 : 17;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  let visible = true;
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  io.observe(host);

  const tmp = new Vector3();
  const camDir = new Vector3();
  let frame = 0;
  const start = performance.now();
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    if (!visible || document.hidden) return;

    if (focusing) {
      globe.quaternion.slerp(target, 0.06);
      if (globe.quaternion.angleTo(target) < 0.002) focusing = false;
    } else if (!dragging) {
      if (autoRotate) globe.rotation.y += 0.0012;
      else {
        globe.rotation.y += velocity.y;
        velocity.y *= 0.94;
        velocity.x *= 0.9;
      }
    }

    const pulse = 1 + Math.sin((now - start) / 450) * 0.12;
    markers.forEach(({ ring }) => { ring.material.opacity = 0.35 + (pulse - 0.88) * 1.2; });

    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(markerMeshes, false)[0];
    const next = hit?.object.userData.slug || null;
    if (next !== hovered) { hovered = next; onHover?.(next); canvas.style.cursor = next ? 'pointer' : 'grab'; }

    // Move HTML labels; hide ones on the far side.
    const rect = canvas.getBoundingClientRect();
    camera.getWorldDirection(camDir);
    markers.forEach(({ dot }, slug) => {
      const el = labels[slug];
      if (!el) return;
      dot.getWorldPosition(tmp);
      const facing = tmp.clone().normalize().dot(camDir.clone().negate()) > 0.15;
      tmp.project(camera);
      el.style.transform = `translate(${((tmp.x + 1) / 2) * rect.width}px, ${((1 - tmp.y) / 2) * rect.height}px)`;
      el.style.opacity = facing ? '1' : '0';
      el.style.pointerEvents = facing ? 'auto' : 'none';
    });

    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(tick);

  return {
    focus,
    setSelection,
    dispose() {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('click', onClick);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      renderer.dispose();
      canvas.remove();
    },
  };
}
