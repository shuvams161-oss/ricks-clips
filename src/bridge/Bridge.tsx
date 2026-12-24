import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, Audio } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { cameraAt, direct, makeWorld } from "./direction";
import { assetsReady } from "../anim";
import words from "./words.json";

type Chunk = { start: number; end: number; text: string; words: { w: string; start: number; end: number }[] };

const Scene: React.FC = () => {
  const f = useCurrentFrame();
  const { scene, camera, gl, advance } = useThree();
  const W = useMemo(makeWorld, []);
  const [h] = useState(() => delayRender("bridge scene + font"));
  useEffect(() => {
    // load the Montserrat variable font used by the captions
    const face = new FontFace("Montserrat", `url(${staticFile("final/Montserrat[wght].ttf")})`);
    face.load().then((loaded) => { (document as any).fonts.add(loaded); }).catch(() => {}).finally(() => {
      assetsReady().then(() => { advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(h); }); });
    });
  }, [h, advance]);
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.0;
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.background = W.scene.background; scene.fog = W.scene.fog ?? null;
  if (!scene.children.includes(W.scene)) scene.add(W.scene);
  const cam = camera as THREE.PerspectiveCamera;
  cameraAt(f, cam);
  direct(f, W, cam);
  return null;
};

export const Bridge: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const chunks = (words as any).chunks as Chunk[];
  // current chunk + current word within it
  const chunk = chunks.find((c) => t >= c.start && t < c.end) ?? chunks[chunks.length - 1];
  const curWord = chunk ? chunk.words.find((w) => t >= w.start && t < w.end) : null;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <AbsoluteFill>
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 42, near: 0.05, far: 3000 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
          <Scene />
        </ThreeCanvas>
      </AbsoluteFill>
      <Audio src={staticFile("bridge/voiceover.mp3")} />
      {chunk && (
        <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 260, pointerEvents: "none" }}>
          <div style={{
            fontFamily: "Montserrat, Arial, sans-serif",
            fontSize: 62,
            fontWeight: 800,
            color: "#fff",
            textAlign: "center",
            lineHeight: 1.15,
            textShadow: "0 0 0 #000, 3px 3px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 0 6px 12px rgba(0,0,0,0.6)",
            maxWidth: 980,
            padding: "0 40px",
          }}>
            {chunk.words.map((w, i) => (
              <span key={i} style={{ color: curWord && curWord.w === w.w && curWord.start === w.start ? "#ffd23f" : "#fff", marginRight: 14 }}>
                {w.w}
              </span>
            ))}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
