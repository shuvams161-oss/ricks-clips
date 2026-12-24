// The DIRECTION of the shot as a pure function of the frame: camera + every character.
// The render (Shot.tsx) and the collision check (checks/collisions.ts) both call this,
// so what the check tests is exactly what you see.
import * as THREE from "three";
import { staticFile } from "remotion";
import { buildDeck } from "./world";
import { Puppet, type Face } from "./puppet";
import { clamp, hit, idle, lerp, span, wobble } from "./anim";

export const DURATION = 120;

/** The props you can drag in Remotion Studio (schema in Root.tsx). The defaults give the shot exactly as designed. */
export type ShotProps = {
  bodyTurn: number;    // 0..1: turns the captain's body (the head keeps facing you, the clothes slide around the torso)
  lampX: number;       // X of the left lantern in metres: the face shadows follow it
  cameraAngle: number; // degrees: orbits the camera around what it looks at
};
export const DEFAULT_PROPS: ShotProps = { bodyTurn: 0, lampX: -1.5, cameraAngle: 0 };
const DROP = 27;           // first frame of the sword's anticipation
const IMPACT = DROP + 7;   // the blade stops at the neck
const CAM_K = 0.78, FOV = 48; // camera distance scale and lens for the ship deck

/** The swordsman's katana: a long slim blade with a bright edge, a dark round guard and a white wrapped grip. */
function makeSword() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: "#dfe6ee", metalness: 0.85, roughness: 0.22 });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.014), steel); blade.position.y = -0.62;
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.95, 0.016), new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.4 }));
  edge.position.set(0.03, -0.62, 0);
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 16), new THREE.MeshStandardMaterial({ color: "#2a2630", metalness: 0.6, roughness: 0.35 }));
  guard.rotation.x = Math.PI / 2; guard.position.y = -0.13;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 10), new THREE.MeshStandardMaterial({ color: "#f3eee6" }));
  g.add(blade, edge, guard, grip);
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = true; });
  blade.userData.moving = "sword";
  return g;
}

/** Build the set and the cast ONCE. */
export function makeWorld() {
  const set = buildDeck();
  // the two pirates of the rum short: art = their head cards and clothes in assets/cast (see puppet.ts)
  const captain = new Puppet({ robe: "#e3352b", trim: "#f7c531", art: "captain", url: staticFile, height: 1.58, seed: 2 });
  const swordsman = new Puppet({ robe: "#1f7a4c", trim: "#a32246", art: "swordsman", url: staticFile, height: 1.68, seed: 5, wide: 1.05 });
  captain.group.position.set(0, 0, 0.6);
  swordsman.group.position.set(0.85, 0, 1.0);
  captain.group.userData.actor = "captain"; swordsman.group.userData.actor = "swordsman";
  const sword = makeSword(); swordsman.hand[1].add(sword);
  for (const p of [captain, swordsman]) set.scene.add(p.group);
  return { set, captain, swordsman, sword, actors: [captain, swordsman] };
}
export type World = ReturnType<typeof makeWorld>;

/** CAMERA: bell 1 (push in, f0-48), 1-frame accent on the impact, bell 2 (pull back to reveal both, f70-112). */
export function cameraAt(f: number, cam: THREE.PerspectiveCamera, p: ShotProps = DEFAULT_PROPS) {
  const a = span(f, -14, 66), b = span(f, 66, 116); // f0 is already mid-move // two bells back to back: the camera never rests
  const pos = new THREE.Vector3(lerp(0.9, 0.3, a), lerp(1.55, 1.15, a), lerp(6.6, 4.1, a));
  pos.lerp(new THREE.Vector3(0.15, 1.75, 6.0), b);
  const look = new THREE.Vector3(lerp(0.45, 0.32, a), lerp(1.05, 0.92, a), 0.5).lerp(new THREE.Vector3(0.4, 1.05, 0.6), b);
  pos.z -= 0.004 * f;                                    // slow drift: never a dead camera
  pos.sub(look).multiplyScalar(CAM_K).add(look);        // the deck is a tight set: the same moves, closer
  if (p.cameraAngle) pos.sub(look).applyAxisAngle(new THREE.Vector3(0, 1, 0), (p.cameraAngle * Math.PI) / 180).add(look);
  cam.position.copy(pos); cam.lookAt(look);
  cam.fov = FOV * (1 - (f === IMPACT ? 0.022 : 0));      // 1-frame accent (+2.2 % zoom) on the impact
  cam.updateProjectionMatrix();
}

/** Every character, every frame. Each line has a reason in the scene. */
export function direct(f: number, W: World, cam: THREE.Camera, p: ShotProps = DEFAULT_PROPS) {
  W.set.setLampX(p.lampX);
  // SWORDSMAN: katana held high, anticipation, 2-frame drop, stops at the captain's neck, the tip wobbles
  const h = hit(f, DROP, { antic: 5, act: 2, settle: 9, dip: 0.18, over: 0.06 });
  const up = 3.0 + 0.20 * Math.sin(f * 0.42);              // held overhead, swaying to threaten
  const down = 5.4;                                      // points left: the blade stops level in front of the captain's chest, under his chin
  const LAUGH0 = IMPACT + 6;                             // the laugh starts as soon as the captain freezes
  W.swordsman.setFace(f < DROP ? "smug" : f < LAUGH0 ? "angry" : "grin");
  const laugh = f > LAUGH0 ? Math.abs(Math.sin((f - LAUGH0) * 0.55)) : 0; // he laughs: the whole body bounces
  W.swordsman.update(cam, { armR: [up + (down - up) * h + 0.05 * wobble(f, IMPACT), 0.05 - 0.45 * h], armL: [0.3 + 0.8 * laugh, 0.9 + 0.65 * laugh], lean: -0.04 * h - 0.05 * laugh, sy: 1 + 0.045 * laugh, headTilt: 0.18 * laugh, yaw: -0.5 });
  W.sword.rotation.z = 0.05 * wobble(f, IMPACT, 0.8, 9);

  // CAPTAIN (protagonist): chewing from f0 (mid-action), freezes, pulls his head in like a turtle, then looks smug into the lens
  const chew = f < IMPACT && Math.floor(f / 6) % 2 === 0;   // faster chew: a new mouthful every 0.2 s
  const cw = f < IMPACT ? Math.max(0, Math.sin(f * 0.9)) : 0; // the hand brings each mouthful up
  const SHOCK_END = IMPACT + 26;                            // he stops being shocked and turns smug earlier
  const face: Face = f < IMPACT ? (chew ? "chew" : "calm") : f < SHOCK_END ? "shock" : "smug";
  W.captain.setFace(face);
  const turtle = f < IMPACT ? 0 : hit(f, IMPACT - 2, { antic: 2, act: 2, settle: 8, dip: 0, over: 0.3 });
  const relax = f > SHOCK_END - 4 ? span(f, SHOCK_END - 4, SHOCK_END + 4) : 0; // the shock lets go: arms come down, head lifts, he turns to the lens
  const fling = turtle * (1 - 0.85 * relax);
  W.captain.update(cam, {
    headDrop: 0.72 * turtle - 0.50 * relax,
    sy: f < IMPACT ? 1 + 0.075 * Math.sin(f * 0.9) : 1 - 0.10 * turtle,
    armL: [-0.15 - 0.55 * fling, 1.3 + 0.8 * fling], armR: f < IMPACT ? [0.15 + 0.10 * cw, -1.3 - 0.3 * cw] : [0.15 + 0.55 * fling, -1.3 - 0.8 * fling],
    headTilt: f < IMPACT ? 0.13 * Math.sin(f * 0.45) : 0.04 * idle(f, 2) + (f > SHOCK_END ? 0.20 * Math.sin(clamp((f - SHOCK_END) / 10) * Math.PI) : 0), // chewing makes the head rock; one smug nod when he turns to the lens
    yaw: 1.4 * p.bodyTurn, // the bodyTurn prop: 0 = facing you (the designed shot)
  });

  W.set.updateLife(f);
}
