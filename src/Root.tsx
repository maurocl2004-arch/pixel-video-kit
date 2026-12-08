import { Composition } from "remotion";
import { length, PlantPal } from "./PlantPal";

// 120 beats a minute at 30 frames a second: a beat is 15 frames. sound.mjs uses the same times.
export const RemotionRoot: React.FC = () => <Composition id="plant-pal" component={PlantPal} durationInFrames={length} fps={30} width={1080} height={1920} />;
