// The sets of "Why Some Bridges Have Giant Metal Balls" (1080x1920, 30 fps, 64 s).
// Every set is a small function that returns a group at the origin (floor y = 0) plus the handles that move.
// Painted canvas textures, plum ink contour lines, real lights (one sun + sky fill per shot).
import * as THREE from "three";
import { hash } from "../anim";
import { INK, FONT, tex, painted, lam, std, box, cyl, ball, ink, inkBox, glow, sky, clouds, water, wind, plate, car, cradle, stormTex } from "./kit";

const MAX_ANISO = 4;
function T(t: THREE.CanvasTexture) { t.anisotropy = MAX_ANISO; return t; }

function facadeTex(base: string, lit: string, seed: number): THREE.CanvasTexture {
  return tex(128, 256, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 128, 256);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 6; c++) {
      const on = hash(r * 7.3 + c * 3.1 + seed) > 0.45;
      g.fillStyle = on ? lit : "rgba(10,20,40,0.55)";
      g.fillRect(8 + c * 20, 10 + r * 15, 11, 9);
    }
  });
}

/** ---------- A. Taipei 101 from a rooftop terrace (S1a) ---------- */
export function setTaipei() {
  const group = new THREE.Group();
  group.add(sky([[0, "#4c3f8c"], [0.4, "#e0687a"], [0.72, "#ffa45c"], [1, "#ffe4a6"]], 200, 120, -45, 26));
  group.add(clouds("#ffd2b0", 5, 3, 170, 46, -40, 36));
  group.add(glow("#ffd27a", 16, 9, 15, -42, 0.8));
  // distant city haze floor
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), lam("#2f4660", painted("#2f4660", 256, 256, 5)));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -16); ground.receiveShadow = true; group.add(ground);
  // city blocks around the tower
  const blocks: [number, number, number, number, string][] = [
    [-13, -14, 5, 7, "#33475e"], [-8.5, -18, 5, 10, "#3b4f6a"], [1.5, -20, 6, 8, "#2f4460"], [7, -22, 5, 11, "#3a4d68"],
    [-18, -20, 6, 5, "#2c4058"], [12.5, -16, 5, 6, "#33475e"], [-1, -26, 6, 13, "#3d5470"], [17, -24, 6, 9, "#2d4a5f"],
  ];
  blocks.forEach(([x, z, w, h, c], i) => {
    const m = box(w, h, w, lam("#ffffff", T(facadeTex(c, "#ffd27a", i + 1))), x, h / 2, z);
    group.add(ink(m, 40));
  });
  // Taipei 101 tower at (-4.2, 0, -10)
  const tower = new THREE.Group(); tower.position.set(-4.2, 0, -10); group.add(tower);
  const teal = std("#2f8f8a", { metalness: 0.25, roughness: 0.4, emissive: "#0e3c3c", emissiveIntensity: 0.45 });
  const trim = std("#f0b23c", { metalness: 0.7, roughness: 0.3, emissive: "#7a4800", emissiveIntensity: 0.35 });
  const conc = lam("#b9b2a4", painted("#b9b2a4", 128, 128, 9));
  tower.add(inkBox(4.6, 2.0, 4.6, conc, 0, 1.0, 0));
  tower.add(inkBox(3.4, 0.7, 3.4, lam("#2c3f55"), 0, 2.35, 0));
  const CUT0 = 2, CUT1 = 3; // two middle sections are a cut-away window that shows the ball
  let y = 2.7;
  for (let i = 0; i < 8; i++) {
    const w = 3.1 - 0.07 * i, h = 1.5;
    if (i === CUT0 || i === CUT1) {
      // window: corner columns + gold frame + dark room behind
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) tower.add(inkBox(0.34, h + 0.1, 0.34, teal, sx * (w / 2 - 0.17), y + h / 2, sz * (w / 2 - 0.17)));
      tower.add(box(w - 0.5, h + 0.1, 0.12, lam("#0e1f2c"), 0, y + h / 2, -w / 2 + 0.22));
    } else {
      tower.add(ink(box(w, h, w, teal, 0, y + h / 2, 0), 40));
    }
    tower.add(box(w + 0.16, 0.14, w + 0.16, trim, 0, y - 0.02, 0));
    y += h + 0.14;
  }
  // gold frame around the cut-away window
  const cutY0 = 2.7 + CUT0 * 1.64, cutH = 3.14;
  for (const sy of [0, 1]) tower.add(box(3.2, 0.2, 0.2, trim, 0, cutY0 + sy * cutH, 1.48));
  for (const sx of [-1, 1]) tower.add(box(0.2, cutH + 0.2, 0.2, trim, sx * 1.5, cutY0 + cutH / 2, 1.48));
  // spire
  tower.add(ink(cyl(0.05, 0.6, 3.4, teal, 0, y + 1.7, 0, 10), 50));
  tower.add(glow("#ffe6a0", 2.2, 0, y + 3.4, 0, 0.9));
  // the hanging gold ball inside the cut-away window (pivot near the top of the window)
  const piv = new THREE.Group(); piv.position.set(0, cutY0 + cutH + 0.2, 1.3); tower.add(piv);
  piv.add(cyl(0.035, 0.035, 0.85, trim, 0, -0.42, 0, 8));
  const ballMat = std("#f6b63a", { metalness: 0.85, roughness: 0.22, emissive: "#8a4500", emissiveIntensity: 0.4 });
  piv.add(ball(0.86, ballMat, 0, -1.72, 0, 28));
  piv.add(glow("#ffffff", 0.7, -0.32, -1.42, 0.72, 0.95));
  // foreground rooftop terrace (where the guide stands)
  const roofM = lam("#3a4258", painted("#3a4258", 256, 256, 12));
  const roof = inkBox(6.4, 0.3, 4.6, roofM, 2.9, -0.15, 2.2); roof.receiveShadow = true; group.add(roof);
  const wood = lam("#8a4a3a", painted("#8a4a3a", 128, 128, 3));
  for (let x = 0.4; x <= 5.6; x += 1.3) group.add(inkBox(0.09, 1.0, 0.09, wood, x, 0.5, 0.1));
  group.add(inkBox(5.4, 0.1, 0.12, wood, 2.95, 1.0, 0.1));
  group.add(inkBox(5.4, 0.07, 0.08, wood, 2.95, 0.55, 0.1));
  group.add(clouds("#ffd9c0", 4, 9, 150, 40, -34, 42));
  return { group, piv, guidePos: [2.6, 0, 1.7] as [number, number, number] };
}

/** ---------- B. Inside the tower room: the gold ball on its cables (S1b, S2) ---------- */
export function setTowerRoom() {
  const group = new THREE.Group();
  group.add(sky([[0, "#2a3a6e"], [0.6, "#4f6fa0"], [1, "#93aac8"]], 120, 80, -20, 10));
  // curved wall with painted panels
  const wallTex = tex(512, 256, (g) => {
    g.fillStyle = "#3c5478"; g.fillRect(0, 0, 512, 256);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
      g.fillStyle = (r + c) % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)";
      g.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
      g.strokeStyle = "rgba(20,26,44,0.75)"; g.lineWidth = 3; g.strokeRect(c * 64 + 2, r * 64 + 2, 60, 60);
      g.fillStyle = "rgba(210,225,250,0.5)";
      for (const [dx, dy] of [[8, 8], [56, 8], [8, 56], [56, 56]]) { g.beginPath(); g.arc(c * 64 + dx, r * 64 + dy, 2.2, 0, 7); g.fill(); }
    }
  });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(3, 2);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 16, 48, 1, true, Math.PI * 0.52, Math.PI * 0.96), new THREE.MeshLambertMaterial({ map: wallTex, color: "#ffffff", side: THREE.BackSide }));
  wall.position.y = 8; group.add(wall);
  // floor + warm pool
  const floor = new THREE.Mesh(new THREE.CircleGeometry(8.5, 40), lam("#2b3c5a", painted("#2b3c5a", 256, 256, 21)));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
  const poolTex = tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, "rgba(255,190,110,0.75)"); r.addColorStop(1, "rgba(255,150,70,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.03; group.add(pool);
  // storm window behind the ball
  const win = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 5.6), new THREE.MeshBasicMaterial({ map: stormTex() }));
  win.position.set(0, 5.3, -7.9); group.add(win);
  const gold = lam("#d9a23a", painted("#d9a23a", 64, 64, 2));
  for (const yy of [2.4, 8.2]) group.add(inkBox(7.2, 0.26, 0.3, gold, 0, yy, -7.8));
  for (const xx of [-3.5, 3.5]) group.add(inkBox(0.26, 6.1, 0.3, gold, xx, 5.3, -7.8));
  const rain = wind(24, { x0: -3.1, x1: 3.1, y0: 2.7, y1: 8.0, z0: -7.7, z1: -7.6, speed: 24, color: "#d7e8ff", len: 0.55, vertical: true });
  group.add(rain.group);
  // ceiling ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.14, 8, 40), lam("#54688a")); ring.rotation.x = Math.PI / 2; ring.position.y = 10.4; group.add(ink(ring, 50));
  // pedestal + gold cradle
  group.add(ink(cyl(2.9, 3.3, 0.5, lam("#2c3c58", painted("#2c3c58", 128, 64, 8)), 0, 0.25, 0, 32), 50));
  const cr = cradle(2.15, "#d9a23a"); cr.position.y = 1.12; group.add(cr);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; group.add(inkBox(0.22, 0.7, 0.22, gold, Math.cos(a) * 2.15, 0.82, Math.sin(a) * 2.15)); }
  // pendulum: cable, collar, the big gold ball
  const piv = new THREE.Group(); piv.position.set(0, 10.2, 0); group.add(piv);
  const steel = lam("#95a3b6", painted("#95a3b6", 64, 64, 4));
  piv.add(cyl(0.07, 0.07, 5.5, steel, 0, -2.75, 0, 10));
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.1, 8, 20), lam("#d9a23a")); collar.rotation.x = Math.PI / 2; collar.position.y = -5.5; piv.add(collar);
  const goldBall = std("#f5b43a", { metalness: 0.88, roughness: 0.2, emissive: "#8a4500", emissiveIntensity: 0.38 });
  const b = ball(1.45, goldBall, 0, -7.0, 0, 36); b.castShadow = true; piv.add(b);
  piv.add(box(2.9, 0.1, 2.9, gold, 0, 8.0, 0)); // ceiling plate the cable hangs from
  piv.add(glow("#ffffff", 1.1, -0.55, -6.35, 1.25, 0.95));
  piv.add(glow("#ffd27a", 5.2, 0, -7.2, 0.4, 0.22));
  return { group, piv, rain, guidePos: [3.7, 0, 1.3] as [number, number, number] };
}

/** ---------- C. Bridge cross-section: deck, towers, cable, steel ball damper, housing, car, wind (S3, S5, S6, S7, S13-15) ---------- */
export function setBridgeX() {
  const group = new THREE.Group();
  group.add(sky([[0, "#35458a"], [0.38, "#d9657e"], [0.72, "#ffab58"], [1, "#ffe7ac"]], 200, 120, -50, 26));
  group.add(clouds("#ffcfa8", 5, 17, 170, 48, -44, 34));
  group.add(glow("#ffd27a", 15, -10, 13, -46, 0.85));
  const w = water("#2f6088", "#cfeaff", 160, 90, 0, -30, -6); group.add(w.mesh);
  group.add(glow("#ffdf9a", 6.5, -2.0, 0.25, -14, 0.55));
  const hill = lam("#234a58", painted("#234a58", 128, 64, 6));
  for (const [x, s, z] of [[-26, 1, -30], [24, 1.3, -34], [34, 0.8, -28]] as [number, number, number][]) { const h = new THREE.Mesh(new THREE.SphereGeometry(9 * s, 20, 12), hill); h.scale.set(1.6, 0.36, 1); h.position.set(x, 0, z); group.add(h); }

  const steelBlue = lam("#3f6285", painted("#3f6285", 256, 64, 4, 34));
  const goldM = lam("#d9a23a", painted("#d9a23a", 64, 64, 2));
  const conc = lam("#dcd4c2", painted("#dcd4c2", 128, 128, 7));
  const rig = new THREE.Group(); group.add(rig); // the deck plus everything that sways with it
  // towers (fixed to the ground, outside the sway group)
  for (const px of [-6.5, 6.5]) {
    for (const pz of [-1.5, 1.5]) group.add(inkBox(0.85, 9.2, 0.85, conc, px, 9.4, pz));
    group.add(inkBox(0.7, 0.5, 3.9, conc, px, 12.6, 0));
    group.add(inkBox(1.0, 0.3, 1.0, goldM, px, 14.15, -1.5));
    group.add(inkBox(1.0, 0.3, 1.0, goldM, px, 14.15, 1.5));
  }
  // main cables between the tower tops (sag at centre) + hangers
  const cableY = (x: number) => { const t = (x + 6.5) / 13; return 6.9 + (14.05 - 6.9) * (2 * t - 1) * (2 * t - 1); };
  for (const pz of [-1.5, 1.5]) {
    const pts: THREE.Vector3[] = []; for (let x = -6.5; x <= 6.5001; x += 0.5) pts.push(new THREE.Vector3(x, cableY(x), pz));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.085, 6), lam("#efe7d2")); group.add(tube);
    for (let x = -5.5; x <= 5.51; x += 1.1) { const cy = cableY(x); const hg = cyl(0.022, 0.022, cy - 5.75, lam("#efe7d2"), x, (cy + 5.75) / 2, pz, 6); group.add(hg); }
  }
  // deck on the sway rig
  const girder = inkBox(28, 0.6, 3.1, steelBlue, 0, 4.7, 0); girder.castShadow = true; girder.receiveShadow = true; rig.add(girder);
  const road = box(28, 0.08, 3.2, lam("#343b48"), 0, 5.04, 0); road.receiveShadow = true; rig.add(road);
  for (let x = -13; x <= 13; x += 2.6) rig.add(box(1.0, 0.02, 0.14, lam("#efe6c8"), x, 5.09, 0));
  for (const pz of [-1.55, 1.55]) {
    rig.add(inkBox(28, 0.11, 0.13, goldM, 0, 5.75, pz));
    for (let x = -13.5; x <= 13.5; x += 1.5) rig.add(box(0.08, 0.68, 0.08, goldM, x, 5.42, pz));
    rig.add(inkBox(28, 0.07, 0.09, goldM, 0, 5.36, pz));
  }
  // the damper hangs under the deck on the sway rig: rod and steel ball
  const piv = new THREE.Group(); piv.position.set(0, 4.42, 0); rig.add(piv);
  piv.add(cyl(0.07, 0.07, 1.25, lam("#8f9bad"), 0, -0.62, 0, 10));
  const ballM = std("#c6cfd9", { metalness: 0.88, roughness: 0.22, emissive: "#3c4a5a", emissiveIntensity: 0.28 });
  const b = ball(0.64, ballM, 0, -1.88, 0, 32); b.castShadow = true; piv.add(b);
  piv.add(glow("#ffffff", 0.55, -0.24, -1.62, 0.58, 0.95));
  // gold cradle ring fixed to the girder
  const cr = cradle(1.0, "#d9a23a"); cr.position.set(0, 2.38, 0); rig.add(cr);
  // housing (S5 "tucked under the deck"): four plates form a box around the ball; the front plate is separate
  const housing = new THREE.Group(); rig.add(housing);
  const hm = lam("#5d7fa3", painted("#5d7fa3", 128, 128, 14)); const hm2 = lam("#4a6a8f", painted("#4a6a8f", 128, 128, 15));
  housing.add(inkBox(2.9, 0.16, 2.2, hm2, 0, 4.24, 0), inkBox(2.9, 0.16, 2.2, hm2, 0, 2.3, 0));
  housing.add(inkBox(0.16, 2.1, 2.2, hm, 1.45, 3.27, 0), inkBox(0.16, 2.1, 2.2, hm, -1.45, 3.27, 0));
  housing.add(inkBox(2.9, 2.1, 0.16, hm2, 0, 3.27, -1.1));
  const front = inkBox(2.9, 2.1, 0.16, hm, 0, 3.27, 1.1); housing.add(front);
  housing.visible = false;
  // maintenance gantry in front of the deck (where the guide stands)
  const gantry = new THREE.Group(); rig.add(gantry);
  const gm = lam("#7a8798", painted("#7a8798", 128, 64, 19));
  const plat = inkBox(2.5, 0.16, 1.7, gm, 2.3, 4.1, 2.45); plat.castShadow = true; plat.receiveShadow = true; plat.userData.solid = "bridgeX.gantry.plat"; gantry.add(plat);
  gantry.add(inkBox(0.14, 0.14, 1.0, gm, 2.3, 4.0, 1.55));
  for (const px of [1.1, 3.5]) gantry.add(inkBox(0.08, 0.95, 0.08, goldM, px, 4.65, 3.25));
  gantry.add(inkBox(2.5, 0.08, 0.09, goldM, 2.3, 5.12, 3.25), inkBox(2.5, 0.06, 0.07, goldM, 2.3, 4.68, 3.25));
  // wind streaks + the two arrows
  const wn = wind(22, { x0: -5, x1: 5, y0: 2.4, y1: 7.4, z0: -1.2, z1: 2.6, speed: 22, color: "#e8f6ff", len: 1.5 });
  wn.group.visible = false; group.add(wn.group);
  const arrow = (color: string, len: number) => {
    const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.2), m); shaft.position.x = -len / 2 - 0.16;
    const head = new THREE.Mesh(new THREE.CircleGeometry(0.34, 3), m); head.rotation.z = -Math.PI / 2; head.position.x = -0.05;
    g.add(shaft, head); return g;
  };
  const arrowWind = arrow("#ffe066", 2.2); arrowWind.position.set(3.4, 6.9, 0.6); arrowWind.visible = false; group.add(arrowWind);
  const arrowBall = arrow("#7fe3ff", 1.8); arrowBall.position.set(2.2, 2.5, 0.9); arrowBall.rotation.y = Math.PI; arrowBall.visible = false; group.add(arrowBall);
  // a car for S5 (drives over the housing)
  const theCar = car("#e04a3a"); theCar.userData.solid = "bridgeX.car"; theCar.visible = false; group.add(theCar);
  const guideAt: [number, number, number] = [1.85, 4.18, 2.5];
  return { group, rig, piv, housing, front, gantry, wind: wn, arrowWind, arrowBall, car: theCar, water: w, guideAt };
}

/** ---------- D. Inside a bridge tower: one heavy pendulum damper (S4, S9) ---------- */
export function setTowerPend() {
  const group = new THREE.Group();
  const wallTex = tex(256, 256, (g) => {
    g.fillStyle = "#4f6280"; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      g.fillStyle = (r + c) % 2 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.08)"; g.fillRect(c * 86 + 2, r * 64 + 2, 82, 60);
      g.strokeStyle = "rgba(18,24,40,0.8)"; g.lineWidth = 3; g.strokeRect(c * 86 + 2, r * 64 + 2, 82, 60);
      g.fillStyle = "rgba(220,232,252,0.5)"; for (const [dx, dy] of [[9, 9], [76, 9], [9, 54], [76, 54]]) { g.beginPath(); g.arc(c * 86 + dx, r * 64 + dy, 2.4, 0, 7); g.fill(); }
    }
  });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(2.4, 2.4);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(15, 19), new THREE.MeshLambertMaterial({ map: wallTex, color: "#ffffff" }));
  wall.position.set(0, 9, -5.2); wall.receiveShadow = true; group.add(wall);
  for (const sx of [-1, 1]) group.add(inkBox(0.95, 19, 0.95, lam("#3f5070", painted("#3f5070", 64, 64, 5)), sx * 5.6, 9.5, -3.6));
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(22, 18), lam("#44556e", painted("#44556e", 256, 256, 23)));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 3); fl.receiveShadow = true; group.add(fl);
  const beam = inkBox(13.5, 0.7, 1.3, lam("#33445e", painted("#33445e", 128, 64, 31)), 0, 10.3, 0); beam.castShadow = true; group.add(beam);
  // lamp
  group.add(inkBox(0.5, 0.4, 0.5, lam("#33445e"), -2.2, 10.05, 0.2));
  group.add(glow("#ffd490", 3.2, -2.2, 9.7, 0.2, 0.85));
  const poolTex = tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, "rgba(255,190,110,0.6)"); r.addColorStop(1, "rgba(255,150,70,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(-0.6, 0.03, 1.4); group.add(pool);
  // the damper
  const piv = new THREE.Group(); piv.position.set(0, 10.0, 0); group.add(piv);
  piv.add(cyl(0.07, 0.07, 6.2, lam("#8f9bad"), 0, -3.1, 0, 10));
  piv.add(box(1.5, 0.14, 1.1, lam("#4a5a74"), 0, 0.06, 0));
  const wM = lam("#5b6c84", painted("#5b6c84", 256, 128, 27, 40));
  const weight = ink(cyl(1.05, 1.05, 1.65, wM, 0, -7.35, 0, 28), 50); weight.castShadow = true; piv.add(weight);
  for (const yy of [-6.62, -8.08]) { const tor = new THREE.Mesh(new THREE.TorusGeometry(1.09, 0.085, 8, 32), lam("#d9a23a")); tor.rotation.x = Math.PI / 2; tor.position.y = yy; piv.add(tor); }
  piv.add(ink(cyl(0.42, 0.42, 0.14, lam("#d9a23a"), 0, -6.5, 0, 18), 50));
  const pl = plate("10 t", 1.5, 0.72, "#d9a23a", "#2b1b0e", "#8a5f14"); pl.position.set(0, -7.35, 1.07); piv.add(pl);
  const btm = ink(cyl(0.5, 0.7, 0.34, lam("#d9a23a"), 0, -8.32, 0, 20), 50); piv.add(btm);
  return { group, piv, engineerPos: [1.85, 0, 0.9] as [number, number, number] };
}

/** ---------- E. Tower chamber with many dampers (S8b): 3 big in front, a rack of 20 on the wall ---------- */
export function setTowerRows() {
  const group = new THREE.Group();
  const wallTex = tex(256, 256, (g) => {
    g.fillStyle = "#3e5374"; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) { g.fillStyle = (r + c) % 2 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.08)"; g.fillRect(c * 64 + 2, r * 44 + 2, 60, 40); g.strokeStyle = "rgba(16,22,38,0.8)"; g.lineWidth = 2.5; g.strokeRect(c * 64 + 2, r * 44 + 2, 60, 40); }
  });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(3, 3);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshLambertMaterial({ map: wallTex, color: "#ffffff" }));
  wall.position.set(0, 9, -5.5); wall.receiveShadow = true; group.add(wall);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), lam("#3a4c68", painted("#3a4c68", 256, 256, 33)));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 2); fl.receiveShadow = true; group.add(fl);
  for (const sx of [-1, 1]) group.add(inkBox(0.8, 18, 0.8, lam("#32435e", painted("#32435e", 64, 64, 6)), sx * 5.4, 9, -3.8));
  group.add(inkBox(12.5, 0.6, 1.0, lam("#2e3e58"), 0, 12.4, 0));
  const goldM = std("#e8b23c", { metalness: 0.82, roughness: 0.25, emissive: "#844600", emissiveIntensity: 0.35 });
  // 3 big dampers in front
  const big: { piv: THREE.Group; ph: number }[] = [];
  [-1.75, 0, 1.75].forEach((x, i) => {
    const piv = new THREE.Group(); piv.position.set(x, 12.2, 0); group.add(piv);
    piv.add(cyl(0.06, 0.06, 5.0, lam("#8f9bad"), 0, -2.5, 0, 10));
    const b = ball(0.8, goldM, 0, -5.9, 0, 30); b.castShadow = true; piv.add(b);
    piv.add(glow("#ffffff", 0.6, -0.3, -5.62, 0.74, 0.95));
    piv.add(glow("#ffd27a", 3.0, 0, -6.0, 0.3, 0.16));
    big.push({ piv, ph: i * 1.1 });
  });
  // rack of 20 small dampers on the back wall (4 x 5)
  const many: { piv: THREE.Group; ph: number }[] = [];
  const smallM = std("#d9a23a", { metalness: 0.75, roughness: 0.3, emissive: "#70400a", emissiveIntensity: 0.35 });
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) {
    const piv = new THREE.Group(); piv.position.set(-3.3 + c * 2.2, 15.2 - r * 2.3, -4.6); group.add(piv);
    piv.add(cyl(0.03, 0.03, 1.1, lam("#8f9bad"), 0, -0.55, 0, 6));
    piv.add(ball(0.38, smallM, 0, -1.35, 0, 16));
    many.push({ piv, ph: r * 0.6 + c * 0.8 });
  }
  return { group, big, many, engineerPos: [1.5, 0, 3.6] as [number, number, number] };
}

/** ---------- F. Akashi-Kaikyo style suspension bridge over the sea at sunset (S8a) ---------- */
export function setAkashi() {
  const group = new THREE.Group();
  group.add(sky([[0, "#34428c"], [0.33, "#c4648a"], [0.62, "#ff9660"], [0.88, "#ffd38c"], [1, "#ffeec0"]], 260, 140, -70, 28));
  group.add(clouds("#ffd0b8", 6, 21, 220, 54, -60, 38));
  group.add(glow("#ffdc96", 22, 8, 14, -66, 0.9));
  const w = water("#3a6ea8", "#e0eeff", 240, 140, 0, -50, 0); w.mesh.position.z = -20; group.add(w.mesh);
  const glitter = new THREE.Mesh(new THREE.PlaneGeometry(5, 46), new THREE.MeshBasicMaterial({ map: tex(64, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,220,150,0.85)"); gr.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glitter.rotation.x = -Math.PI / 2; glitter.position.set(4.6, 0.04, -18); glitter.rotation.z = Math.PI; group.add(glitter);
  const hillM = lam("#1f4a46", painted("#1f4a46", 128, 64, 44));
  for (const [x, s, z] of [[-30, 1.5, -34], [32, 1.3, -38], [44, 1.8, -44], [-46, 1.7, -42]] as [number, number, number][]) { const h = new THREE.Mesh(new THREE.SphereGeometry(9 * s, 20, 12), hillM); h.scale.set(1.5, 0.34, 1); h.position.set(x, 0, z); group.add(h); }
  // the bridge, built big and scaled down to 0.66, placed far back
  const br = new THREE.Group(); br.scale.setScalar(0.66); br.position.set(0, 0, -22); group.add(br);
  const conc = lam("#e8e2d2", painted("#e8e2d2", 128, 128, 7));
  const deckM = lam("#d8cfbd", painted("#d8cfbd", 256, 64, 4, 30));
  br.add(inkBox(100, 0.66, 3.3, deckM, 0, 6.0, 0)); br.add(box(100, 0.07, 3.4, lam("#39404e"), 0, 6.36, 0));
  for (const pz of [-1.65, 1.65]) br.add(inkBox(100, 0.12, 0.14, lam("#e8e2d2"), 0, 6.95, pz));
  for (const px of [-9.5, 9.5]) {
    for (const pz of [-1.45, 1.45]) br.add(inkBox(0.86, 15.6, 0.86, conc, px, 7.8, pz));
    br.add(inkBox(0.7, 0.55, 3.8, conc, px, 9.8, 0), inkBox(0.7, 0.55, 3.8, conc, px, 12.8, 0), inkBox(1.1, 0.36, 1.1, conc, px, 15.75, -1.45), inkBox(1.1, 0.36, 1.1, conc, px, 15.75, 1.45));
    for (const pz of [-1.45, 1.45]) br.add(inkBox(2.2, 5.5, 2.2, conc, px, 2.7, pz));
  }
  for (const px of [-30, 30]) { br.add(inkBox(2.4, 5.6, 3.0, conc, px, 2.8, 0)); }
  const cablePts = [-48, -30, -9.5, -4.5, 0, 4.5, 9.5, 30, 48], cableYs = [7.6, 9.8, 15.3, 10.4, 8.2, 10.4, 15.3, 9.8, 7.6];
  const cy = (x: number) => { for (let i = 0; i < cablePts.length - 1; i++) if (x >= cablePts[i] && x <= cablePts[i + 1]) { const t = (x - cablePts[i]) / (cablePts[i + 1] - cablePts[i]); return cableYs[i] + (cableYs[i + 1] - cableYs[i]) * t; } return 7.6; };
  for (const pz of [-1.45, 1.45]) {
    const pts: THREE.Vector3[] = []; for (let x = -48; x <= 48.001; x += 1.2) pts.push(new THREE.Vector3(x, cy(x), pz));
    br.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.13, 6), lam("#f4efe2")));
    for (let x = -44; x <= 44.01; x += 2.2) { const y0 = cy(x); if (y0 - 6.9 < 0.2) continue; br.add(cyl(0.028, 0.028, y0 - 6.9, lam("#f4efe2"), x, (y0 + 6.9) / 2, pz, 6)); }
  }
  // foreground lookout rock (where the guide stands, close to the camera)
  const rock = inkBox(4.8, 0.95, 3.6, lam("#465850", painted("#465850", 128, 128, 51)), 2.3, 0.45, 5.2); rock.receiveShadow = true; rock.userData.solid = "akashi.rock"; group.add(rock);
  group.add(inkBox(4.9, 0.14, 3.7, lam("#5d7a52", painted("#5d7a52", 128, 64, 52)), 2.3, 0.95, 5.2));
  return { group, water: w, guidePos: [2.3, 1.02, 5.2] as [number, number, number] };
}

/** ---------- G. Volgograd "dancing" bridge: deck segments bouncing on a wave, cars, CLOSED barrier (S10) ---------- */
export function setVolgograd() {
  const group = new THREE.Group();
  group.add(sky([[0, "#4a6380"], [0.55, "#95adbf"], [1, "#dbe4e6"]], 200, 120, -50, 24));
  group.add(clouds("#eef4f6", 9, 31, 180, 50, -44, 30));
  const w = water("#4a7c9a", "#e2f0f8", 160, 100, 0, -35, -8); group.add(w.mesh);
  // embankment on the camera side (left), where the guide watches
  const bankM = lam("#6d7a64", painted("#6d7a64", 128, 128, 61));
  const bank = inkBox(10, 1.35, 8, bankM, -4.6, 0.67, 3.9); bank.receiveShadow = true; bank.userData.solid = "volgograd.bank"; group.add(bank);
  group.add(box(10, 0.12, 8, lam("#5f8f52", painted("#5f8f52", 128, 64, 62)), -4.6, 1.4, 3.9));
  // 15 deck segments
  const N = 15, STEP = 2.36;
  const segs: THREE.Group[] = [];
  const deckM = lam("#8e98a4", painted("#8e98a4", 128, 64, 63)); const railM = lam("#c9d2dc", painted("#c9d2dc", 64, 64, 64));
  for (let i = 0; i < N; i++) {
    const s = new THREE.Group(); s.position.set(-16.5 + i * STEP, 4.8, 0); group.add(s);
    const dk = inkBox(2.3, 0.52, 3.2, deckM, 0, 0, 0); dk.castShadow = true; dk.receiveShadow = true; s.add(dk);
    s.add(box(2.3, 0.07, 3.3, lam("#363d4a"), 0, 0.29, 0));
    for (const pz of [-1.55, 1.55]) { s.add(inkBox(2.3, 0.08, 0.1, railM, 0, 1.02, pz)); s.add(box(0.08, 0.72, 0.08, railM, -1.0, 0.62, pz), box(0.08, 0.72, 0.08, railM, 1.0, 0.62, pz)); }
    segs.push(s);
  }
  // piers
  const conc = lam("#b9b6aa", painted("#b9b6aa", 64, 64, 65));
  for (const px of [-8.5, 8.5]) group.add(inkBox(1.3, 4.4, 2.7, conc, px, 2.2, 0));
  // cars riding on three segments
  const cars = [car("#e04a3a"), car("#f2c531"), car("#3a7ee0")];
  cars.forEach((c, i) => { c.userData.solid = "volgograd.car"; c.position.set(-16.5 + (3 + i * 3) * STEP + 1.18, 5.4, 0); group.add(c); });
  // CLOSED barrier that pops up on the deck near the right
  const barrier = new THREE.Group(); barrier.userData.solid = "volgograd.barrier"; group.add(barrier);
  const stripeTex = tex(256, 32, (g) => { g.fillStyle = "#d42a2a"; g.fillRect(0, 0, 256, 32); g.fillStyle = "#ffffff"; for (let x = -32; x < 256; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 24, 0); g.lineTo(x + 44, 32); g.lineTo(x + 20, 32); g.fill(); } });
  const bar = inkBox(0.2, 0.26, 3.0, lam("#ffffff", stripeTex), 0, 0, 0); barrier.add(bar);
  for (const pz of [-1.45, 1.45]) barrier.add(inkBox(0.12, 1.3, 0.12, lam("#c9d2dc"), 0, -0.5, pz));
  const sign = plate("CLOSED", 2.3, 0.85, "#d42a2a", "#ffffff", "#ffffff"); sign.position.set(-0.05, 1.15, 0.0); sign.rotation.y = -Math.PI / 2; barrier.add(sign);
  barrier.visible = false;
  const wn = wind(26, { x0: -9, x1: 9, y0: 3.2, y1: 10.5, z0: -2.6, z1: 2.8, speed: 30, color: "#eef7ff", len: 2.4 }); group.add(wn.group);
  return { group, segs, cars, barrier, wind: wn, N, STEP, water: w, guidePos: [-3.0, 1.47, 3.6] as [number, number, number] };
}

/** ---------- H. Under the deck: crew installing 12 dampers in two rows of six (S11) ---------- */
export function setInstall() {
  const group = new THREE.Group();
  group.add(sky([[0, "#34458e"], [0.45, "#d9657e"], [0.8, "#ffab58"], [1, "#ffe6ac"]], 140, 90, -20, 8));
  const w = water("#2f6088", "#cfeaff", 120, 70, -1.4, -30, 0); w.mesh.position.z = -12; group.add(w.mesh);
  const steel = lam("#40587a", painted("#40587a", 256, 128, 71, 36));
  for (const pz of [-2.3, 2.3]) { const gd = inkBox(19, 1.0, 0.7, steel, 0, 8.0, pz); group.add(gd); }
  for (let x = -8.2; x <= 8.21; x += 2.05) group.add(inkBox(0.34, 0.55, 6.2, lam("#34496a", painted("#34496a", 64, 64, 72)), x, 7.55, 0));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), lam("#2c3b52", painted("#2c3b52", 256, 256, 73))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
  for (let x = -8; x <= 8.01; x += 2.67) group.add(inkBox(0.12, 2.2, 0.12, lam("#c9962e"), x, 1.1, -3.6));
  group.add(inkBox(17, 0.1, 0.12, lam("#c9962e"), 0, 2.2, -3.6));
  // 12 dampers: row z = -0.95 (back) and z = +0.95 (front), 6 each
  const dampers: THREE.Group[] = [];
  const wM = lam("#67798f", painted("#67798f", 128, 128, 74, 30)); const goldM = lam("#d9a23a");
  for (let row = 0; row < 2; row++) for (let c = 0; c < 6; c++) {
    const x = -3.0 + c * 1.2, z = row === 0 ? -0.95 : 0.95;
    const g = new THREE.Group(); g.position.set(x, 5.5, z); group.add(g);
    g.add(cyl(0.05, 0.05, 1.6, lam("#8f9bad"), 0, 1.25, 0, 8));
    const wt = ink(cyl(0.36, 0.42, 0.95, wM, 0, 0, 0, 20), 45); wt.castShadow = true; g.add(wt);
    const tor = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 22), goldM); tor.rotation.x = Math.PI / 2; tor.position.y = 0.34; g.add(tor);
    g.add(ink(cyl(0.2, 0.2, 0.14, goldM, 0, -0.5, 0, 16), 45));
    g.userData.solid = "install.damper"; g.visible = false; dampers.push(g);
  }
  return { group, dampers, water: w, engineerPos: [-1.7, 0, 3.2] as [number, number, number], helperPos: [0.9, 0, 3.6] as [number, number, number] };
}

/** ---------- I. Hong Kong-Zhuhai-Macao bridge: long sea viaduct with cable-stayed pylons (S12a) ---------- */
export function setHzmb() {
  const group = new THREE.Group();
  group.add(sky([[0, "#283a84"], [0.35, "#b45c88"], [0.68, "#ff9a58"], [1, "#ffe3a2"]], 300, 160, -80, 30));
  group.add(glow("#ffe0a0", 28, -6, 10, -74, 0.95));
  group.add(clouds("#ffc8a6", 7, 41, 250, 60, -70, 40));
  const w = water("#255b8c", "#ffd9a8", 320, 180, 0, -55, 0); w.mesh.position.z = -30; group.add(w.mesh);
  const glit = new THREE.Mesh(new THREE.PlaneGeometry(9, 70), new THREE.MeshBasicMaterial({ map: tex(64, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,220,150,0.8)"); gr.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glit.rotation.x = -Math.PI / 2; glit.position.set(-3, 0.05, -34); glit.rotation.z = Math.PI; group.add(glit);
  const far = lam("#3b4a6c", painted("#3b4a6c", 128, 64, 81));
  for (const [x, s, z] of [[-50, 2.2, -70], [-16, 1.5, -72], [26, 2.0, -68], [60, 1.6, -66]] as [number, number, number][]) { const h = new THREE.Mesh(new THREE.SphereGeometry(9 * s, 20, 12), far); h.scale.set(1.8, 0.3, 1); h.position.set(x, 0, z); group.add(h); }
  // bridge: sweeps from near right to far left
  const br = new THREE.Group(); br.position.set(0, 0, -32); br.rotation.y = -0.58; group.add(br);
  const conc = lam("#e2ded2", painted("#e2ded2", 128, 128, 82)); const deckM = lam("#d5dbe0", painted("#d5dbe0", 256, 64, 83, 30));
  const X0 = -55, X1 = 78, CX = (X0 + X1) / 2, LEN = X1 - X0;
  br.add(box(LEN, 0.72, 4.8, deckM, CX, 5.15, 0)); br.add(inkBox(LEN, 0.14, 4.9, lam("#eef2f4"), CX, 5.6, 0));
  br.add(box(LEN, 0.06, 4.6, lam("#39404e"), CX, 5.53, 0));
  for (const pz of [-2.35, 2.35]) br.add(box(LEN, 0.13, 0.13, lam("#eef2f4"), CX, 6.5, pz));
  for (let x = X0 + 4; x < X1; x += 11) { br.add(box(1.4, 5.0, 3.0, conc, x, 2.5, 0)); br.add(box(18, 0.4, 3.4, conc, x, 3.4, 0)); }
  const strut = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
    const d = b.clone().sub(a), len = d.length(); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), lam("#f2efe6"));
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); br.add(m);
  };
  for (const px of [-28, -4, 20, 44]) {
    for (const pz of [-1.9, 1.9]) { br.add(inkBox(1.0, 22, 1.0, conc, px, 11, pz)); br.add(inkBox(1.6, 4.0, 1.6, conc, px, 2.0, pz)); }
    for (const yy of [12.5, 17.5, 21.4]) br.add(inkBox(0.8, 0.6, 4.6, conc, px, yy, 0));
    for (const pz of [-1.9, 1.9]) for (const dx of [-14, -9, -5, 5, 9, 14]) strut(new THREE.Vector3(px, 21.6, pz), new THREE.Vector3(px + dx, 5.9, pz), 0.07);
  }
  // foreground viewpoint (guide stands here)
  const rock = inkBox(4.6, 0.95, 3.6, lam("#465850", painted("#465850", 128, 128, 51)), 2.6, 0.45, 8.4); rock.receiveShadow = true; rock.userData.solid = "hzmb.rock"; group.add(rock);
  group.add(inkBox(4.7, 0.14, 3.7, lam("#5d7a52", painted("#5d7a52", 128, 64, 52)), 2.6, 0.95, 8.4));
  return { group, water: w, guidePos: [2.6, 1.02, 8.4] as [number, number, number] };
}

/** ---------- J. Inside a steel deck box section: the hidden dampers and the engineer's torch (S12b) ---------- */
export function setDeckBox() {
  const group = new THREE.Group();
  const steel = lam("#3c567c", painted("#3c567c", 256, 128, 91, 36)); const dark = lam("#283a54", painted("#283a54", 128, 128, 92));
  for (let z = 3; z >= -17; z -= 2) {
    for (const sx of [-1, 1]) group.add(inkBox(0.28, 3.7, 0.22, steel, sx * 2.65, 1.85, z));
    group.add(inkBox(5.6, 0.28, 0.24, steel, 0, 3.75, z));
    group.add(inkBox(5.6, 0.2, 0.24, dark, 0, -0.08, z));
  }
  for (const sx of [-1, 1]) for (const yy of [0.25, 3.45]) group.add(inkBox(0.2, 0.22, 22, dark, sx * 2.55, yy, -7));
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 22), lam("#31445f", painted("#31445f", 256, 128, 93))); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.02, -7); fl.receiveShadow = true; group.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshBasicMaterial({ color: "#101826" })); back.position.set(0, 1.9, -18); group.add(back);
  // row of hidden dampers on the right side
  const dm = lam("#6a7c92", painted("#6a7c92", 128, 128, 94, 30)); const goldM = lam("#e8c04a");
  const units: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(); g.position.set(1.95, 0.6, 1.4 - i * 1.8); group.add(g);
    const cy = ink(cyl(0.33, 0.33, 1.0, dm, 0, 0, 0, 20), 45); g.add(cy);
    const tor = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.05, 6, 22), goldM); tor.rotation.x = Math.PI / 2; g.add(tor);
    g.add(inkBox(0.62, 0.12, 0.62, dark, 0, -0.56, 0));
    g.userData.solid = "deckBox.unit"; units.push(g);
  }
  // torch: spot light + target + glow at the engineer's hand
  const spot = new THREE.SpotLight("#ffe2a0", 90, 30, 0.42, 0.7, 1.3); spot.position.set(0.1, 1.55, 0.2); group.add(spot);
  const target = new THREE.Object3D(); target.position.set(1.95, 0.7, -2); group.add(target); spot.target = target;
  const torchGlow = glow("#ffe7b0", 1.5, 0.1, 1.55, 0.2, 0.9); group.add(torchGlow);
  return { group, spot, target, torchGlow, units, engineerPos: [0.3, 0.03, -1.6] as [number, number, number] };
}

export type SetTaipei = ReturnType<typeof setTaipei>;
export type SetTowerRoom = ReturnType<typeof setTowerRoom>;
export type SetBridgeX = ReturnType<typeof setBridgeX>;
export type SetTowerPend = ReturnType<typeof setTowerPend>;
export type SetTowerRows = ReturnType<typeof setTowerRows>;
export type SetAkashi = ReturnType<typeof setAkashi>;
export type SetVolgograd = ReturnType<typeof setVolgograd>;
export type SetInstall = ReturnType<typeof setInstall>;
export type SetHzmb = ReturnType<typeof setHzmb>;
export type SetDeckBox = ReturnType<typeof setDeckBox>;
export type BridgeSets = { taipei: SetTaipei; towerRoom: SetTowerRoom; bridgeX: SetBridgeX; towerPend: SetTowerPend; towerRows: SetTowerRows; akashi: SetAkashi; volgograd: SetVolgograd; install: SetInstall; hzmb: SetHzmb; deckBox: SetDeckBox; water: { update: (f: number) => void }[] };
export { FONT, INK };
