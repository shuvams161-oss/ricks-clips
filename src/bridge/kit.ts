// Small building kit for the bridge short: painted canvas textures, ink outlines, primitives, glow sprites, wind streaks.
import * as THREE from "three";
import { makeCanvas, hash } from "../anim";

export const INK = "#241826";
export const FONT = "Montserrat, Arial, sans-serif";

export function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const [c, g] = makeCanvas(w, h);
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c as HTMLCanvasElement);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** Painted flat colour: 3-5 tones of brush dabs over a base, never a flat fill. */
export function painted(base: string, w = 256, h = 256, seed = 1, dabs = 60): THREE.CanvasTexture {
  return tex(w, h, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < dabs; i++) {
      const x = hash(i * 3.1 + seed) * w, y = hash(i * 7.7 + seed * 2) * h, rw = 20 + hash(i * 1.3) * 70, rh = 8 + hash(i * 5.1) * 26;
      g.fillStyle = i % 2 ? `rgba(255,255,255,${0.03 + 0.05 * hash(i + seed)})` : `rgba(0,0,0,${0.03 + 0.06 * hash(i * 2 + seed)})`;
      g.beginPath(); g.ellipse(x, y, rw, rh, hash(i) * 3, 0, 7); g.fill();
    }
  });
}

export function lam(color: string, map?: THREE.Texture | null, extra: Partial<THREE.MeshLambertMaterialParameters> = {}) {
  return new THREE.MeshLambertMaterial({ color: map ? "#ffffff" : color, map: map ?? null, ...extra });
}
export function std(color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, ...o });
}

export function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o;
}
export function cyl(rt: number, rb: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 16): THREE.Mesh {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); return o;
}
export function ball(r: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 28): THREE.Mesh {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(12, seg / 2)), m); o.position.set(x, y, z); return o;
}

/** Ink contour: edge lines on a mesh, in plum ink, slightly outside the surface. */
export function ink(mesh: THREE.Mesh, threshold = 35, w = 1.6): THREE.Mesh {
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, threshold), new THREE.LineBasicMaterial({ color: INK, linewidth: w }));
  e.scale.setScalar(1.002); mesh.add(e); return mesh;
}
export function inkBox(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  return ink(box(w, h, d, m, x, y, z));
}

/** A soft additive glow (halo around a lamp, the sun, a shine on a metal ball). */
export function glow(color: string, size: number, x = 0, y = 0, z = 0, core = 0.9): THREE.Sprite {
  const t = tex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, color); r.addColorStop(0.35, color.replace("1)", "0.35)")); r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: core }));
  s.scale.set(size, size, 1); s.position.set(x, y, z); return s;
}

/** Vertical gradient sky on a big plane that faces the camera (+z). */
export function skyPlane(stops: [number, string][], w = 160, h = 100, z = -60, y = 22): THREE.Mesh {
  const t = tex(64, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    for (const [p, c] of stops) gr.addColorStop(p, c);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: false, depthWrite: false }));
  m.position.set(0, y, z); return m;
}
export function sky(stops: [number, string][], w = 160, h = 100, z = -60, y = 22): THREE.Mesh {
  const t = tex(64, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    for (const [p, c] of stops) gr.addColorStop(p, c);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: false, depthWrite: false }));
  m.position.set(0, y, z); return m;
}

/** Painted clouds: soft lumps on a transparent canvas, put on planes in the sky. */
export function clouds(color: string, n: number, seed: number, w = 160, h = 46, z = -50, y = 30): THREE.Mesh {
  const t = tex(1024, 320, (g) => {
    g.clearRect(0, 0, 1024, 320);
    for (let i = 0; i < n; i++) {
      const cx = hash(i * 3.3 + seed) * 980 + 20, cy = 60 + hash(i * 5.7 + seed) * 160, r = 30 + hash(i + seed * 3) * 46;
      for (let k = 0; k < 6; k++) {
        const gr = g.createRadialGradient(cx + (k - 2.5) * r * 0.7, cy + (hash(i + k) - 0.5) * 14, 2, cx + (k - 2.5) * r * 0.7, cy, r);
        gr.addColorStop(0, color); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr; g.beginPath(); g.arc(cx + (k - 2.5) * r * 0.7, cy, r, 0, 7); g.fill();
      }
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, opacity: 0.85 }));
  m.position.set(0, y, z); return m;
}

/** Water: painted plane with moving ripple strokes (uv scroll, deterministic). */
export function water(color: string, highlight: string, w: number, d: number, y = 0, z = 0, zc = -10): { mesh: THREE.Mesh; update: (f: number) => void } {
  const t = tex(512, 512, (g) => {
    g.fillStyle = color; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const x = hash(i * 2.7) * 512, yy = hash(i * 6.1) * 512, ww = 14 + hash(i * 1.9) * 46;
      g.strokeStyle = i % 3 ? highlight : "rgba(0,0,0,0.10)"; g.globalAlpha = 0.25 + 0.35 * hash(i * 4.3); g.lineWidth = 1.5 + 2 * hash(i);
      g.beginPath(); g.moveTo(x - ww, yy); g.quadraticCurveTo(x, yy - 4, x + ww, yy); g.stroke();
    }
    g.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 14, d / 14);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, y, z - d / 2 + (zc + 0)); return { mesh: m, update: (f: number) => { t.offset.set(f * 0.0012, f * 0.0028); } };
}

/** Wind: thin streaks of light that fly across the set (deterministic loop). Returns update(f). */
export function wind(count: number, o: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; speed: number; color?: string; len?: number; vertical?: boolean }): { group: THREE.Group; update: (f: number, k?: number) => void } {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: o.color ?? "#ffffff", transparent: true, opacity: 0.55, depthWrite: false });
  const len = o.len ?? 1.6, items: THREE.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.035, 0.035), mat);
    items.push(m); group.add(m);
  }
  const update = (f: number, k = 1) => {
    const span = o.x1 - o.x0;
    items.forEach((m, i) => {
      const ph = (hash(i * 9.1) + f * o.speed * (0.7 + 0.6 * hash(i * 2.3)) / span) % 1;
      const x = o.x0 + ph * span, y = o.y0 + (o.y1 - o.y0) * hash(i * 4.7), z = o.z0 + (o.z1 - o.z0) * hash(i * 6.2);
      if (o.vertical) { m.position.set(x, o.y0 + (o.y1 - o.y0) * (1 - ph), z); m.rotation.z = 0.18; }
      else { m.position.set(x, y, z); m.rotation.z = 0.04 * Math.sin(i + f * 0.1); }
      m.visible = k > 0.02; (m.material as THREE.MeshBasicMaterial).opacity = 0.5 * k;
    });
  };
  update(0);
  return { group, update };
}

/** A sign plate with painted text (for "CLOSED", "10 t", "96", ...). */
export function plate(text: string, w: number, h: number, bg: string, fg: string, border?: string): THREE.Mesh {
  const t = tex(512, Math.round(512 * h / w), (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (border) { g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(10, 10, W - 20, H - 20); }
    g.fillStyle = fg; g.font = `900 ${Math.round(H * 0.52)}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, W / 2, H / 2 + 2);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  return m;
}

/** A simple painted car (box body, cabin, 4 wheels, ink outline). Origin at the middle of the wheel base, on the road. */
export function car(color: string): THREE.Group {
  const g = new THREE.Group();
  const body = inkBox(1.9, 0.5, 0.95, lam(color), 0, 0.5, 0);
  const cab = inkBox(1.0, 0.42, 0.86, lam("#dfe9f2"), -0.08, 0.92, 0);
  const win = box(1.02, 0.26, 0.88, lam("#2c4f6e"), -0.08, 0.95, 0);
  g.add(body, cab, win);
  const wm = lam("#20222a");
  for (const [x, z] of [[-0.6, 0.48], [0.6, 0.48], [-0.6, -0.48], [0.6, -0.48]]) g.add(cyl(0.22, 0.22, 0.14, wm, x, 0.22, z, 12));
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; } });
  return g;
}

/** A ring of ink at the base of a hanging weight (cradle), open on top. */
export function cradle(r: number, color: string): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 8, 32), lam(color));
  m.rotation.x = Math.PI / 2; return ink(m);
}

/** Textured sky for storm windows: diagonal rain strokes. */
export function stormTex(): THREE.CanvasTexture {
  return tex(256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#2a3f6e"); gr.addColorStop(0.6, "#5577a8"); gr.addColorStop(1, "#8fa6c4");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 2;
    for (let i = 0; i < 70; i++) { const x = hash(i * 3.1) * 300, y = hash(i * 7.3) * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 16, y + 46); g.stroke(); }
  });
}
