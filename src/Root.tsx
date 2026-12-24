import React from "react";
import { Composition } from "remotion";
import { z } from "zod";
import { Opening } from "./opening/videos/piratas/PiratasShort";
import { Shot } from "./Shot";
import { Bridge } from "./bridge/Bridge";
import { DEFAULT_PROPS } from "./direction";

// Drag these in Remotion Studio (right panel, Props). The defaults render the shot exactly as designed.
export const hookSchema = z.object({
  look: z.enum(["final", "v1"]),
  bodyTurn: z.number().min(0).max(1).step(0.01),
  lampX: z.number().min(-3).max(3).step(0.05),
  cameraAngle: z.number().min(-30).max(30).step(1),
});

const Hook: React.FC<z.infer<typeof hookSchema>> = props =>
  props.look === "v1" ? <Shot {...props} /> : <Opening bodyTurn={props.bodyTurn} />;

export const Root: React.FC = () => (
  <>
    <Composition id="Hook" component={Hook} schema={hookSchema} defaultProps={{ ...DEFAULT_PROPS, look: "final" }} durationInFrames={150}
      calculateMetadata={({props}) => ({durationInFrames: props.look === "v1" ? 120 : 150})} fps={30} width={1080} height={1920} />
    <Composition id="Bridge" component={Bridge} durationInFrames={1920} fps={30} width={1080} height={1920} />
  </>
);
