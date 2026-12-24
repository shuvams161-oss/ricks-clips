// DIRECTION of "Why Some Bridges Have Giant Metal Balls" (1080x1920, 30 fps, 64 s).
// One pure function of the frame: which set is on, the camera, the sun, and every character.
// The renderer (Bridge.tsx) and the collision check (checks/bridge.ts) both call this.
import * as THREE from "three";
import { staticFile } from "remotion";
import { Puppet, type Face } from "../puppet";
import { clamp, hit, idle, lerp, span, wobble } from "../anim";
import { setTaipei, setTowerRoom, setBridgeX, setTowerPend, setTowerRows, setAkashi, setVolgograd, setInstall, setHzmb, setDeckBox } from "./sets";

export const FPS = 30;
export const DURATION = 1920; // 64.0 s
const F = (t: number) => Math.round(t * FPS);

/** Shot table: word-anchored cuts (times from the voiceover word timings). */
export const SHOTS = [
  { id: "S1a", f0: 0, f1: F(1.68) },            // "You've seen the giant steel ball inside"
  { id: "S1b", f0: F(1.68), f1: F(4.32) },      // "Taipei 101. It weighs 660 tonnes,"
  { id: "S2", f0: F(4.32), f1: F(10.02) },      // "and it keeps the tower steady in a typhoon."
  { id: "S3", f0: F(10.02), f1: F(13.12) },     // "Now, the same trick hides in bridges."
  { id: "S4", f0: F(13.12), f1: F(18.46) },     // "Meet the tuned mass damper, a heavy weight that hangs inside a tower,"
  { id: "S5", f0: F(18.46), f1: F(20.98) },     // "or sits tucked under the deck."
  { id: "S6", f0: F(20.98), f1: F(25.88) },     // "When the wind pushes the bridge one way, the ball swings the other way."
  { id: "S7", f0: F(25.88), f1: F(27.86) },     // "The two motions cancel."
  { id: "S8a", f0: F(27.86), f1: F(30.14) },    // "Japan's Akashi-Kaikyo bridge"
  { id: "S8b", f0: F(30.14), f1: F(33.56) },    // "keeps 20 of these dampers in each tower,"
  { id: "S9", f0: F(33.56), f1: F(36.44) },     // "with masses of about 10 tonnes."
  { id: "S10", f0: F(36.44), f1: F(41.54) },    // "Russia's Volgograd bridge bounced so hard it had to close."
  { id: "S11", f0: F(41.54), f1: F(46.84) },    // "Engineers added 12 5.2-tonne dampers under the deck."
  { id: "S12a", f0: F(46.84), f1: F(49.8) },    // "The Hong Kong-Zhuhai-Macao bridge"
  { id: "S12b", f0: F(49.8), f1: F(54.14) },    // "hides 96 of them inside some steel deck sections."
  { id: "S13", f0: F(54.14), f1: F(58.28) },    // "Big bridges bend in the wind. They are built to."
  { id: "S15", f0: F(58.28), f1: DURATION },    // "The ball makes sure they never swing out of control."
] as const;
type ShotId = (typeof SHOTS)[number]["id"];
const shotAt = (f: number) => SHOTS.find((s) => f >= s.f0 && f < s.f1) ?? SHOTS[SHOTS.length - 1];

type CamDef = { p0: [number, number, number]; p1: [number, number, number]; l0: [number, number, number]; l1: [number, number, number] };
const CAM: Record<ShotId, CamDef> = {
  S1a: { p0: [5.2, 2.5, 7.4], p1: [3.6, 2.1, 5.6], l0: [-1.6, 3.4, -3.5], l1: [-2.0, 4.4, -4.5] },
  S1b: { p0: [2.6, 3.9, 7.6], p1: [1.5, 3.6, 6.1], l0: [0.4, 3.4, 0], l1: [0.1, 3.6, 0] },
  S2: { p0: [2.4, 2.4, 10.3], p1: [1.4, 2.2, 8.2], l0: [0.7, 3.1, 0], l1: [0.6, 2.9, 0] },
  S3: { p0: [2.0, 5.0, 30.0], p1: [0.8, 4.5, 24.0], l0: [0, 5.5, 0], l1: [0, 5.2, 0] },
  S4: { p0: [2.4, 2.0, 8.6], p1: [1.6, 1.8, 7.4], l0: [0.8, 3.2, 0], l1: [0.7, 3.3, 0] },
  S5: { p0: [2.6, 3.5, 8.2], p1: [1.9, 3.2, 6.4], l0: [1.0, 3.6, 0], l1: [0.85, 3.4, 0] },
  S6: { p0: [3.6, 4.2, 12.2], p1: [2.2, 3.8, 9.8], l0: [0.3, 4.0, 0], l1: [0.2, 3.8, 0] },
  S7: { p0: [2.6, 3.9, 10.6], p1: [2.0, 3.7, 9.4], l0: [0.4, 3.8, 0], l1: [0.35, 3.8, 0] },
  S8a: { p0: [2.2, 2.2, 13.0], p1: [2.0, 2.0, 11.6], l0: [0.1, 4.4, -12], l1: [0.1, 4.5, -12] },
  S8b: { p0: [0.9, 4.4, 13.2], p1: [0.3, 4.8, 11.0], l0: [0.15, 5.5, 0], l1: [0.1, 5.6, 0] },
  S9: { p0: [1.9, 1.9, 5.9], p1: [1.1, 1.7, 4.9], l0: [0.4, 2.2, 0], l1: [0.3, 2.25, 0] },
  S10: { p0: [-1.0, 3.2, 15.0], p1: [-1.6, 2.8, 12.8], l0: [0.5, 4.2, 0], l1: [0.5, 4.1, 0] },
  S11: { p0: [-2.6, 5.5, 8.0], p1: [0.0, 5.0, 14.6], l0: [-2.0, 5.3, 0], l1: [0.0, 4.9, 0] },
  S12a: { p0: [2.8, 2.8, 14.6], p1: [2.2, 2.4, 13.2], l0: [0.2, 4.6, -6], l1: [0.0, 4.7, -6] },
  S12b: { p0: [-1.1, 1.9, 5.2], p1: [-0.5, 1.7, 3.2], l0: [0.6, 1.3, -4], l1: [1.1, 1.1, -6] },
  S13: { p0: [2.8, 3.9, 11.8], p1: [1.8, 3.6, 9.4], l0: [0.5, 4.0, 0], l1: [0.45, 3.8, 0] },
  S15: { p0: [2.2, 3.9, 9.2], p1: [3.2, 4.3, 11.8], l0: [0.6, 3.8, 0], l1: [0.7, 4.0, 0] },
};

type LightDef = { bg: string; hs: string; hg: string; hi: number; sc: string; si: number; sun: [number, number, number]; fog?: [string, number, number] };
const LIGHT: Record<ShotId, LightDef> = {
  S1a: { bg: "#5a4a8a", hs: "#ffd2a0", hg: "#5a3a5a", hi: 0.95, sc: "#ffb070", si: 1.5, sun: [-10, 12, 9] },
  S1b: { bg: "#2c3c66", hs: "#9fb6e0", hg: "#3a2a44", hi: 0.85, sc: "#ffd0a0", si: 1.1, sun: [4, 14, 10] },
  S2: { bg: "#2c3c66", hs: "#9fb6e0", hg: "#3a2a44", hi: 0.85, sc: "#ffd0a0", si: 1.1, sun: [4, 14, 10] },
  S3: { bg: "#3d4a86", hs: "#ffc8a8", hg: "#4a3550", hi: 0.95, sc: "#ffb068", si: 1.6, sun: [-12, 9, 12] },
  S4: { bg: "#33415e", hs: "#9fb4d8", hg: "#3a2c48", hi: 0.75, sc: "#ffc890", si: 0.9, sun: [3, 12, 10] },
  S5: { bg: "#3d4a86", hs: "#ffc8a8", hg: "#4a3550", hi: 0.95, sc: "#ffb068", si: 1.6, sun: [-12, 9, 12] },
  S6: { bg: "#3d4a86", hs: "#ffc8a8", hg: "#4a3550", hi: 0.95, sc: "#ffb068", si: 1.6, sun: [-12, 9, 12] },
  S7: { bg: "#3d4a86", hs: "#ffc8a8", hg: "#4a3550", hi: 0.95, sc: "#ffb068", si: 1.6, sun: [-12, 9, 12] },
  S8a: { bg: "#34428c", hs: "#ffc0a0", hg: "#42304e", hi: 1.0, sc: "#ffb870", si: 1.7, sun: [8, 10, 10] },
  S8b: { bg: "#32405c", hs: "#a8bce0", hg: "#362a44", hi: 0.8, sc: "#ffc890", si: 1.0, sun: [3, 12, 12] },
  S9: { bg: "#33415e", hs: "#b0c4e4", hg: "#3a2c48", hi: 0.8, sc: "#ffc890", si: 1.05, sun: [3, 12, 10] },
  S10: { bg: "#9db3c2", hs: "#dfe9ee", hg: "#5a6470", hi: 1.15, sc: "#f4f7ff", si: 1.25, sun: [-8, 14, 8] },
  S11: { bg: "#3a4780", hs: "#ffc8a8", hg: "#44304c", hi: 0.95, sc: "#ffb068", si: 1.5, sun: [-10, 10, 12] },
  S12a: { bg: "#2e3f86", hs: "#ffc0a0", hg: "#3e2e4e", hi: 1.0, sc: "#ffc070", si: 1.7, sun: [8, 9, 10] },
  S12b: { bg: "#182234", hs: "#7f97c0", hg: "#1e1c2e", hi: 0.55, sc: "#ffd8a0", si: 0.5, sun: [0, 10, 0] },
  S13: { bg: "#3d4a86", hs: "#ffc8a8", hg: "#4a3550", hi: 0.95, sc: "#ffb068", si: 1.6, sun: [-12, 9, 12] },
  S15: { bg: "#3d4a86", hs: "#ffc8a8", hg: "#4a3550", hi: 0.95, sc: "#ffb068", si: 1.6, sun: [-12, 9, 12] },
};

export type BridgeWorld = ReturnType<typeof makeWorld>;
export function makeWorld() {
  const scene = new THREE.Scene();
  const sets = {
    taipei: setTaipei(), towerRoom: setTowerRoom(), bridgeX: setBridgeX(), towerPend: setTowerPend(), towerRows: setTowerRows(),
    akashi: setAkashi(), volgograd: setVolgograd(), install: setInstall(), hzmb: setHzmb(), deckBox: setDeckBox(),
  };
  const all: THREE.Group[] = [];
  for (const k of Object.keys(sets) as (keyof typeof sets)[]) { const s = sets[k]; s.group.visible = false; scene.add(s.group); all.push(s.group); }
  const guide = new Puppet({ robe: "#2f6fd6", trim: "#ffd23f", hair: "cap", hairColor: "#1f3b73", height: 1.7, seed: 3 });
  const engineer = new Puppet({ robe: "#f07a1f", trim: "#ffe08a", hair: "cap", hairColor: "#f4f1e6", height: 1.68, seed: 7, wide: 1.05 });
  const helper = new Puppet({ robe: "#2f9e6a", trim: "#ffe08a", hair: "topknot", hairColor: "#2a2230", height: 1.66, seed: 11 });
  const actors = [guide, engineer, helper];
  actors.forEach((p, i) => { p.group.visible = false; p.group.userData.actor = ["guide", "engineer", "helper"][i]; scene.add(p.group); });
  // global lights (one sun with shadows + sky fill for every shot)
  const hemi = new THREE.HemisphereLight("#ffd2a0", "#5a3a5a", 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#ffb070", 1.5); sun.position.set(-10, 12, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 });
  scene.add(sun, sun.target);
  return { scene, sets, guide, engineer, helper, actors, hemi, sun, water: [sets.bridgeX.water, sets.akashi.water, sets.volgograd.water, sets.hzmb.water, sets.install.water] };
}

const show = (p: Puppet, pos: [number, number, number], on = true) => { p.group.visible = on; if (on) p.group.position.set(pos[0], pos[1], pos[2]); };

/** CAMERA: one bell per shot; a 1-frame accent (+2 % fov) on the big bounce of the Volgograd bridge. */
export function cameraAt(f: number, cam: THREE.PerspectiveCamera) {
  const s = shotAt(f), c = CAM[s.id];
  const a = span(f, s.f0 - 5, s.f1 + 3);
  const p = new THREE.Vector3(lerp(c.p0[0], c.p1[0], a), lerp(c.p0[1], c.p1[1], a), lerp(c.p0[2], c.p1[2], a));
  const l = new THREE.Vector3(lerp(c.l0[0], c.l1[0], a), lerp(c.l0[1], c.l1[1], a), lerp(c.l0[2], c.l1[2], a));
  cam.position.copy(p); cam.lookAt(l);
  const ACCENT = F(38.7);
  cam.fov = 42 * (1 - (f === ACCENT ? 0.02 : 0));
  cam.updateProjectionMatrix();
}

/** Poses of one shot. Returns the name of the set that is on; positions the puppets. */
function act(id: ShotId, f: number, W: BridgeWorld, cam: THREE.Camera) {
  const g = W.guide, e = W.engineer, h = W.helper;
  const { taipei, towerRoom, bridgeX, towerPend, towerRows, akashi, volgograd, install, hzmb, deckBox } = W.sets;
  let on: THREE.Group = taipei.group;
  const bob = (k: number, seed: number, amp = 0.04) => 1 + amp * Math.sin(f * k + seed);
  const wave = (k: number, seed: number, amp: number) => amp * Math.sin(f * k + seed);

  if (id === "S1a") {
    on = taipei.group;
    taipei.piv.rotation.z = 0.22 * Math.sin(f * 0.2);
    show(g, taipei.guidePos);
    const faces: Face[] = ["grin", "smug", "grin", "calm", "grin"];
    g.setFace(faces[Math.floor(f / 10) % faces.length]);
    g.update(cam, { armR: [2.5 + 0.16 * Math.sin(f * 0.32), 0.22 + 0.1 * Math.sin(f * 0.32)], armL: [-0.35 - 0.3 * Math.sin(f * 0.32 + 1), 0.5], lean: -0.05 + 0.05 * Math.sin(f * 0.36), sy: bob(0.42, 0, 0.045), headTilt: 0.1 * Math.sin(f * 0.3), yaw: 0.15 });
  } else if (id === "S1b") {
    on = towerRoom.group;
    towerRoom.piv.rotation.z = 0.22 * Math.sin(f * 0.135);
    towerRoom.rain.update(f, 1);
  } else if (id === "S2") {
    on = towerRoom.group;
    const amp = lerp(0.085, 0.135, span(f, s0("S2") + 70, s0("S2") + 130));
    towerRoom.piv.rotation.z = amp * Math.sin(f * 0.12);
    towerRoom.rain.update(f, 1);
    show(g, towerRoom.guidePos);
    const calm = f < s0("S2") + 40, shockT = f >= s0("S2") + 40 && f < s0("S2") + 105;
    g.setFace(calm ? "calm" : shockT ? "shock" : "grin");
    if (calm) g.update(cam, { armL: [-2.4 - 0.1 * Math.sin(f * 0.3), -0.15], armR: [0.25, 0.4], headTilt: -0.12, yaw: 0.25, sy: bob(0.3, 1, 0.025) });
    else if (shockT) g.update(cam, { armL: [-2.1 + 0.2 * Math.sin(f * 0.7), 0.5], armR: [2.1 - 0.2 * Math.sin(f * 0.7), 0.5], sy: 0.94 + 0.03 * Math.sin(f * 0.6), headDrop: 0.3, headTilt: 0.06 * Math.sin(f * 0.9) });
    else { const b = Math.abs(Math.sin((f - s0("S2") - 105) * 0.42)); g.update(cam, { armR: [2.35 + 0.15 * b, -0.55 - 0.2 * b], armL: [-0.35 - 0.4 * b, 0.7], sy: 1 + 0.05 * b, lean: -0.04 * b, headTilt: 0.14 * b }); }
  } else if (id === "S3") {
    on = bridgeX.group;
    bridgeX.housing.visible = false; bridgeX.gantry.visible = true;
    bridgeX.piv.rotation.z = 0.1 * Math.sin(f * 0.14);
    bridgeX.rig.position.x = 0;
    bridgeX.wind.update(f, 0.3);
    bridgeX.car.visible = true; bridgeX.car.position.set(-9 + (f - s0("S3")) * 0.13, 5.1, 0);
  } else if (id === "S4") {
    on = towerPend.group;
    towerPend.piv.rotation.z = 0.055 * Math.sin(f * 0.14);
    show(e, towerPend.engineerPos);
    const f0 = s0("S4");
    e.setFace(Math.floor((f - f0) / 22) % 2 ? "grin" : "smug");
    e.update(cam, { armL: [-2.25 - 0.12 * Math.sin(f * 0.3), 0.28 + 0.1 * Math.sin(f * 0.3)], armR: [2.2 + 0.16 * Math.sin(f * 0.36), 0.2], lean: -0.06 + 0.04 * Math.sin(f * 0.36), sy: bob(0.42, 1, 0.035), headTilt: 0.1 * Math.sin(f * 0.32) });
  } else if (id === "S5") {
    on = bridgeX.group;
    bridgeX.housing.visible = true; bridgeX.front.visible = false; bridgeX.gantry.visible = true;
    bridgeX.piv.rotation.z = 0.05 * Math.sin(f * 0.2);
    bridgeX.rig.position.x = 0; bridgeX.wind.update(f, 0.15);
    bridgeX.car.visible = true; bridgeX.car.position.set(-2.8 + (f - s0("S5")) * 0.065, 5.1, 0);
    show(g, bridgeX.guideAt);
    g.setFace(Math.floor(f / 9) % 2 ? "smug" : "grin");
    g.update(cam, { armL: [-1.15 - 0.18 * Math.sin(f * 0.42), 0.5 + 0.25 * Math.sin(f * 0.42)], armR: [0.3, 0.5], lean: 0.05 + 0.03 * Math.sin(f * 0.42), sy: bob(0.42, 2, 0.04), headTilt: 0.1 * Math.sin(f * 0.4) });
  } else if (id === "S6") {
    on = bridgeX.group;
    bridgeX.housing.visible = false; bridgeX.gantry.visible = true;
    const f0 = s0("S6");
    const push = span(f, f0 + 14, f0 + 50);                       // wind pushes the deck left on "pushes the bridge"
    const dx = -0.5 * push + 0.03 * wobble(f, f0 + 50, 0.5, 7);
    const swing = 0.36 * span(f, f0 + 70, f0 + 112);               // on "the ball swings": it swings the other way (right)
    bridgeX.rig.position.x = dx;
    bridgeX.piv.rotation.z = swing;
    bridgeX.wind.update(f, push);
    bridgeX.arrowWind.visible = push > 0.15 && swing < 0.1; bridgeX.arrowWind.position.y = 6.9 + 0.08 * Math.sin(f * 0.5);
    bridgeX.arrowBall.visible = swing > 0.2;
    bridgeX.car.visible = true; bridgeX.car.position.set(-5.5 + (f - f0) * 0.08 + dx, 5.1, 0);
    show(g, [bridgeX.guideAt[0] + dx, bridgeX.guideAt[1], bridgeX.guideAt[2]]);
    if (swing < 0.1) { // bracing against the wind
      g.setFace("shock");
      g.update(cam, { armL: [-1.7 - 0.2 * Math.sin(f * 0.6), -0.3], armR: [-0.9 - 0.2 * Math.sin(f * 0.6), 0.6], lean: 0.1, sy: 0.95 + 0.02 * Math.sin(f * 0.6), headTilt: -0.08 });
    } else {
      g.setFace("smug");
      g.update(cam, { armR: [1.95 + 0.18 * Math.sin(f * 0.45), 0.22], armL: [-0.3, 0.5], lean: -0.04, sy: bob(0.45, 3, 0.035), headTilt: 0.12 * Math.sin(f * 0.45) });
    }
  } else if (id === "S7") {
    on = bridgeX.group;
    bridgeX.housing.visible = false; bridgeX.gantry.visible = true;
    const f0 = s0("S7");
    const push = 1 - span(f, f0, f0 + 22);
    const dx = -0.5 * push + 0.05 * wobble(f, f0 + 20, 0.55, 6);
    const swing = 0.36 * (1 - span(f, f0 + 2, f0 + 30)) - 0.07 * wobble(f, f0 + 28, 0.55, 6);
    bridgeX.rig.position.x = dx; bridgeX.piv.rotation.z = swing;
    bridgeX.wind.update(f, 0.12 * push);
    bridgeX.arrowWind.visible = false; bridgeX.arrowBall.visible = false;
    bridgeX.car.visible = false;
    show(g, [bridgeX.guideAt[0] + dx, bridgeX.guideAt[1], bridgeX.guideAt[2]]);
    const b = Math.abs(Math.sin((f - f0) * 0.48));
    g.setFace("grin");
    g.update(cam, { armL: [-1.9 - 0.15 * b, 0.3], armR: [1.9 + 0.15 * b, 0.3], sy: 1 + 0.05 * b, lean: -0.04 * b, headTilt: 0.16 * b });
  } else if (id === "S8a") {
    on = akashi.group;
    show(g, akashi.guidePos);
    g.setFace(Math.floor(f / 12) % 2 ? "grin" : "smug");
    g.update(cam, { armL: [-2.45 - 0.15 * Math.sin(f * 0.34), 0.25], armR: [0.45, -0.5 + 0.2 * Math.sin(f * 0.34)], yaw: 0.2, lean: -0.04, sy: bob(0.42, 4, 0.045), headTilt: 0.12 * Math.sin(f * 0.34) });
  } else if (id === "S8b") {
    on = towerRows.group;
    const f0 = s0("S8b");
    towerRows.big.forEach((b, i) => { b.piv.rotation.z = 0.15 * Math.sin(f * 0.13 + b.ph) * (1 + 0.25 * span(f, f0, f0 + 40)); });
    towerRows.many.forEach((m) => { m.piv.rotation.z = 0.12 * Math.sin(f * 0.15 + m.ph); });
    show(e, towerRows.engineerPos);
    e.setFace(Math.floor((f - f0) / 14) % 2 ? "grin" : "smug");
    e.update(cam, { armR: [2.5 + 0.18 * Math.sin(f * 0.4), 0.2], armL: [-0.5 - 0.3 * Math.sin(f * 0.4), 0.8], sy: bob(0.4, 5, 0.045), lean: -0.05 + 0.04 * Math.sin(f * 0.4), headTilt: 0.12 });
  } else if (id === "S9") {
    on = towerPend.group;
    const f0 = s0("S9");
    const strain = Math.max(0, Math.sin((f - f0) * 0.42));
    towerPend.piv.rotation.z = 0.045 * span(f, f0 + 3, f0 + 34) + 0.01 * wobble(f, f0 + 34, 0.6, 6);
    show(e, towerPend.engineerPos);
    e.setFace(f < f0 + 46 ? "angry" : f < f0 + 62 ? "shock" : "grin");
    e.update(cam, { armL: [-1.5 - 0.28 * strain, 0.2 + 0.5 * strain], armR: [0.7 + 0.2 * strain, 1.1 - 0.4 * strain], lean: 0.06 + 0.05 * strain, sy: 0.97 + 0.03 * strain, headTilt: 0.12 * Math.sin(f * 0.6), yaw: -0.35 });
  } else if (id === "S10") {
    on = volgograd.group;
    const f0 = s0("S10");
    const A = 0.1 + 0.9 * span(f, f0 + 22, f0 + 66);
    const segY = (i: number) => 0.86 * A * Math.sin(i * 0.72 - f * 0.5);
    volgograd.segs.forEach((s, i) => { s.position.y = 4.8 + segY(i); s.rotation.z = 0.1 * A * Math.cos(i * 0.72 - f * 0.5); });
    const hopK = span(f, f0 + 26, f0 + 60);
    volgograd.cars.forEach((c, i) => {
      const seg = 5 + i;
      c.position.set(-16.5 + seg * volgograd.STEP + 1.18, 5.12 + segY(seg) + hopK * (0.25 + 0.6 * Math.abs(Math.sin(f * 0.42 + i * 1.3))), 0);
      c.rotation.z = 0.3 * hopK * Math.cos(f * 0.42 + i * 1.3);
    });
    const appear = hit(f, f0 + 112, { antic: 2, act: 3, settle: 7, dip: 0, over: 0.12 });
    volgograd.barrier.visible = appear > 0.001;
    volgograd.barrier.position.set(2.4, 5.25 + segY(8) + (appear - 1) * 2.2, 0);
    volgograd.barrier.rotation.z = 0.08 * A * Math.cos(8 * 0.72 - f * 0.5);
    volgograd.wind.update(f, 0.55 + 0.45 * span(f, f0 + 10, f0 + 46));
    show(g, volgograd.guidePos);
    if (f < f0 + 46) { g.setFace("calm"); g.update(cam, { armL: [-2.35 - 0.12 * Math.sin(f * 0.35), 0.2], armR: [0.3, 0.4], sy: bob(0.36, 6, 0.03), headTilt: 0.08 * Math.sin(f * 0.34) }); }
    else if (f < f0 + 112) { g.setFace("shock"); g.update(cam, { armL: [-2.15 + 0.25 * Math.sin(f * 0.66), 0.5], armR: [2.15 - 0.25 * Math.sin(f * 0.66), 0.5], sy: 0.94 + 0.035 * Math.abs(Math.sin(f * 0.5)), headDrop: 0.28, headTilt: 0.08 * Math.sin(f * 0.66) }); }
    else { const b = Math.abs(Math.sin((f - f0 - 112) * 0.44)); g.setFace("grin"); g.update(cam, { armR: [2.3 + 0.15 * b, -0.55], armL: [-0.35 - 0.4 * b, 0.7], sy: 1 + 0.05 * b, headTilt: 0.14 * b }); }
  } else if (id === "S11") {
    on = install.group;
    const f0 = s0("S11");
    install.dampers.forEach((d, i) => {
      const ti = f0 + 26 + i * 5;
      const hh = hit(f, ti, { antic: 1, act: 3, settle: 6, dip: 0, over: 0.1 });
      d.visible = f >= ti - 1;
      d.position.y = 5.5 + (1 - clamp(hh)) * 2.6;
    });
    show(e, install.engineerPos); show(h, install.helperPos);
    e.setFace(Math.floor((f - f0) / 16) % 2 ? "grin" : "smug");
    e.update(cam, { armR: [2.45 + 0.2 * Math.sin(f * 0.42), 0.2], armL: [-0.5 - 0.3 * Math.sin(f * 0.42), 0.8], sy: bob(0.42, 7, 0.045), lean: -0.05 + 0.04 * Math.sin(f * 0.42), headTilt: 0.12 * Math.sin(f * 0.42) });
    const cheer = span(f, f0 + 78, f0 + 92), b = cheer * Math.abs(Math.sin(f * 0.5));
    h.setFace(f < f0 + 30 ? "calm" : f < f0 + 78 ? "shock" : "grin");
    h.update(cam, { armL: [-0.4 - 1.9 * cheer, 0.3 * cheer], armR: [0.4 + 1.9 * cheer, 0.3 * cheer], sy: 1 + 0.06 * b, lean: -0.05 * cheer, headTilt: 0.16 * b });
  } else if (id === "S12a") {
    on = hzmb.group;
    show(g, hzmb.guidePos);
    g.setFace(Math.floor(f / 11) % 2 ? "grin" : "smug");
    g.update(cam, { armL: [-2.5 - 0.14 * Math.sin(f * 0.36), 0.2], armR: [0.5, -0.6 + 0.25 * Math.sin(f * 0.36)], yaw: 0.2, lean: -0.04, sy: bob(0.42, 8, 0.045), headTilt: 0.12 * Math.sin(f * 0.36) });
  } else if (id === "S12b") {
    on = deckBox.group;
    const f0 = s0("S12b");
    const sw = span(f, f0, f0 + 100);
    deckBox.spot.position.set(0.55, 1.5, -1.2); deckBox.torchGlow.position.set(0.55, 1.5, -1.2);
    deckBox.target.position.set(1.95, 0.85, 1.5 - 9.5 * sw);
    show(e, deckBox.engineerPos);
    e.setFace(Math.floor((f - f0) / 15) % 2 ? "grin" : "smug");
    e.update(cam, { armR: [1.15 + 0.08 * Math.sin(f * 0.5), 0.55], armL: [-0.5 - 0.25 * Math.sin(f * 0.5), 0.7], sy: bob(0.42, 9, 0.04), headTilt: 0.12 * Math.sin(f * 0.42), yaw: 0.25 });
  } else if (id === "S13") {
    on = bridgeX.group;
    bridgeX.housing.visible = false; bridgeX.gantry.visible = true; bridgeX.car.visible = false;
    const w = Math.sin(f * 0.11);
    const dx = -0.5 * (0.5 + 0.5 * w);
    bridgeX.rig.position.x = dx; bridgeX.rig.rotation.z = 0.014 * w; bridgeX.piv.rotation.z = -0.2 * w;
    bridgeX.wind.update(f, 0.65);
    show(g, [bridgeX.guideAt[0] + dx, bridgeX.guideAt[1], bridgeX.guideAt[2]]);
    const f0 = s0("S13"), built = f >= F(56.84); // "They are built to."
    if (!built) { g.setFace("smug"); g.update(cam, { armR: [1.95 + 0.15 * Math.sin(f * 0.4), 0.25], armL: [-0.3, 0.5], lean: -0.03, sy: bob(0.4, 10, 0.035), headTilt: 0.1 * Math.sin(f * 0.4) }); }
    else { const b = Math.abs(Math.sin((f - Math.max(f0, F(56.84))) * 0.5)); g.setFace("grin"); g.update(cam, { armR: [2.25 + 0.18 * b, -0.5 - 0.15 * b], armL: [-0.4 - 0.45 * b, 0.7], sy: 1 + 0.05 * b, lean: -0.04 * b, headTilt: 0.16 * b }); }
  } else {
    on = bridgeX.group;
    bridgeX.housing.visible = false; bridgeX.gantry.visible = true; bridgeX.car.visible = false;
    const f0 = s0("S15");
    const decay = Math.exp(-(f - f0) / 260);
    const w = decay * Math.sin((f - f0) * 0.13);
    const dx = -0.45 * w;
    bridgeX.rig.position.x = dx; bridgeX.rig.rotation.z = 0.01 * w; bridgeX.piv.rotation.z = -0.26 * w;
    bridgeX.wind.update(f, 0.35);
    show(g, [bridgeX.guideAt[0] + dx, bridgeX.guideAt[1], bridgeX.guideAt[2]]);
    const done = f >= F(59.04); // "makes sure" -> thumbs up and a nod
    const b = Math.abs(Math.sin((f - F(59.04)) * 0.42)) * (done ? 1 : 0);
    g.setFace(done ? "smug" : "calm");
    g.update(cam, { armR: [2.15 + 0.12 * b, -0.55 - 0.2 * b], armL: [-0.35 - 0.35 * b, 0.7], sy: 1 + 0.035 * b + 0.02 * Math.sin(f * 0.3), lean: -0.03 * b, headTilt: 0.14 * b + 0.05 * idle(f, 3) });
  }
  return on;
}
const s0 = (id: ShotId) => SHOTS.find((s) => s.id === id)!.f0;

/** Every frame: pick the set, the light, the camera and the acting. */
export function direct(f: number, W: BridgeWorld, cam: THREE.PerspectiveCamera) {
  const s = shotAt(f);
  for (const p of W.actors) p.group.visible = false;
  for (const k of Object.keys(W.sets) as (keyof typeof W.sets)[]) W.sets[k].group.visible = false;
  // reset the parts that only some shots touch (BEFORE the acting of the shot sets them)
  const { bridgeX, towerPend, towerRows, volgograd, install, hzmb, akashi, towerRoom, taipei, deckBox } = W.sets;
  bridgeX.rig.rotation.z = 0; bridgeX.rig.position.x = 0; bridgeX.front.visible = true; bridgeX.arrowWind.visible = false; bridgeX.arrowBall.visible = false;
  bridgeX.car.visible = false; bridgeX.car.position.set(1000, 0, 0); bridgeX.gantry.visible = true; bridgeX.housing.visible = false;
  volgograd.barrier.visible = false; install.dampers.forEach((d) => { d.visible = false; });
  const on = act(s.id, f, W, cam);
  on.visible = true;
  // light
  const L = LIGHT[s.id];
  W.scene.background = new THREE.Color(L.bg);
  W.hemi.color.set(L.hs); W.hemi.groundColor.set(L.hg); W.hemi.intensity = L.hi;
  W.sun.color.set(L.sc); W.sun.intensity = L.si; W.sun.position.set(L.sun[0], L.sun[1], L.sun[2]); W.sun.target.position.set(0, 0, 0);
  // alive water + drifting clouds
  W.water.forEach((w) => w.update(f));
  towerRoom.rain.update(f, 1);
  void towerPend; void hzmb; void akashi; void taipei; void deckBox;
}
