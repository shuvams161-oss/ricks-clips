// Example hook shot (4 s, 1080x1920): everything the skill asks for, working together.
// - f0 is already mid-action (the captain is chewing, the swordsman's katana is already up).
// - ONE protagonist with a physical action; the other reacts a few frames later.
// - The camera never stands still: one smooth "bell" push from wide to close, a 1-frame accent on the impact,
//   then a second bell that pulls back to reveal the consequence.
// - Fast action = anticipation 5 f, action 2 f, overshoot and settle; the blade wobbles after it stops.
// - Faces swap in 1 frame and hold; the protagonist looks at the lens.
// The direction itself lives in direction.ts (a pure function of the frame, shared with the collision check).
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { cameraAt, direct, makeWorld, type ShotProps } from "./direction";
import { assetsReady } from "./anim";

const Scene: React.FC<{ p: ShotProps }> = ({ p }) => {
  const f = useCurrentFrame();
  const { scene, camera, gl, advance } = useThree();
  const W = useMemo(makeWorld, []);
  // hold the frame until the deck model, the sky and the puppets' art have loaded
  const [h] = useState(() => delayRender("deck, sky and cast art"));
  useEffect(() => { assetsReady().then(() => { advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(h); }); }); }, [h, advance]);
  // renderer: ACES filmic tone mapping and real soft shadows (the starting point: ACES greys painted colours; a later prompt fixes it)
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.0;
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.background = W.set.scene.background; scene.fog = W.set.scene.fog ?? null;
  if (!scene.children.includes(W.set.scene)) scene.add(W.set.scene);
  const cam = camera as THREE.PerspectiveCamera;
  cameraAt(f, cam, p);
  direct(f, W, cam, p);
  return null;
};

export const Shot: React.FC<ShotProps> = (p) => (
  // No colour grade yet: the starting point shows the raw render (the colour prompt in PROMPTS.md adds the grade)
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 42, near: 0.05, far: 3000 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <Scene p={p} />
      </ThreeCanvas>
    </AbsoluteFill>
  </AbsoluteFill>
);
