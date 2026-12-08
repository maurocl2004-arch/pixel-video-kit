import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { color, Level, move, Pixels, Shot, Star, Tag, text, Words } from "./parts";

const linear = (t: number) => t;
/** The recording, in points of the app it shows, and where its floor ends. */
const office: [number, number] = [396, 317], floor = 266;

/** A slow camera move over the recording, with the floor at the bottom of the picture. */
const Office: React.FC<{ x: number; from: number; to: number; start?: number }> = ({ x, from, to, start = 0 }) => {
  const zoom = move(useCurrentFrame(), [0, 120], [from, to], linear), height = 880;
  return <Shot clip="office" points={office} from={start} box={{ top: 720, height }} camera={{ x, y: floor - height / 2 / zoom, zoom }} />;
};

const Plants: React.FC = () => (
  <Level wall={color.green}>
    <div style={{ ...text, top: 260 }}><Words size={150} at={-30}>{"My plants\ntext me now."}</Words></div>
    <Office x={198} from={2.9} to={3.5} />
  </Level>
);

/** The corner of a speech bubble, over its border. */
const tail = ["owwwwwwwo", "owwwwwwwo", "owwwwwwo.", "owwwwwo..", "owwwwo...", "owwwo....", "owwo.....", "owo......", "oo......."];

const Thirsty: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Level wall={color.yellow}>
      <div style={{ ...text, top: 270, background: color.paper, border: `8px solid ${color.ink}`, padding: "36px 52px 48px", transformOrigin: "0 100%", opacity: frame < 8 ? 0 : 1, scale: String(move(frame, [8, 18], [0.6, 1])) }}>
        <Words size={130} at={10}>{"Hi! I’m\nthirsty."}</Words>
        <div style={{ position: "absolute", left: 60, bottom: 0 }}><Pixels rows={tail} fills={{ o: color.ink, w: color.paper }} size={8} left={0} top={-8} /></div>
      </div>
      <Office x={115} from={4.4} to={5.2} start={20} />
      <Tag at={66} size={96}>Every day.</Tag>
    </Level>
  );
};

const cactus = [
  ".......rr.......",
  "......orro......",
  ".....ogglgo.....",
  ".....ogglgo..oo.",
  ".oo..ogglgo.oglo",
  "oglo.ogglgo.oglo",
  "oglo.ogglgo.oglo",
  "oggooogglgooggo.",
  "ogggggggggggggo.",
  ".oggggggggggoo..",
  "..oooogglgoo....",
  ".....ogglgo.....",
  ".....ogglgo.....",
  "..oooooooooooo..",
  "..opppppppphho..",
  "...opppppphho...",
  "...opppppphho...",
  "....oooooooo....",
];

const Cactus: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Level wall={color.orange}>
      <div style={{ ...text, top: 260 }}><Words size={150} at={6}>{"The cactus\nnever calls."}</Words></div>
      <div style={{ position: "absolute", top: 1500, width: 1080, height: 376, background: color.cream, borderTop: `8px solid ${color.ink}` }} />
      <div style={{ position: "absolute", inset: 0, scale: String(move(frame, [0, 90], [1, 1.06], linear)), transformOrigin: "50% 80%" }}>
        <Pixels rows={cactus} fills={{ o: color.ink, g: "#5E9C62", l: "#8CC58A", p: "#C8643C", h: "#E58A5C", r: "#F2A7B5" }} size={46} left={172} top={716} />
      </div>
    </Level>
  );
};

const End: React.FC = () => (
  <AbsoluteFill style={{ background: color.night, overflow: "hidden" }}>
    {Array.from({ length: 46 }, (_, n) => <Star key={n} n={n} />)}
    <div style={{ ...text, top: 620 }}><Words size={150} at={6} fill={color.paper}>{"Made with\ncode."}</Words></div>
    <div style={{ ...text, top: 950 }}><Words size={150} at={46} fill={color.yellow}>{"All of it."}</Words></div>
  </AbsoluteFill>
);

/** The scenes, with how many frames they last. 15 frames is a beat of the music in sound.mjs. */
const scenes: [React.FC, number][] = [[Plants, 90], [Thirsty, 120], [Cactus, 90], [End, 120]];
export const length = scenes.reduce((sum, [, frames]) => sum + frames, 0);

export const PlantPal: React.FC = () => (
  <>
    {scenes.map(([Scene, frames], i) => (
      <Sequence key={i} from={scenes.slice(0, i).reduce((sum, [, before]) => sum + before, 0)} durationInFrames={frames}><Scene /></Sequence>
    ))}
    <Audio src={staticFile("plant-pal.wav")} />
  </>
);
