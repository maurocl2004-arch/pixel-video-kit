import { Video } from "@remotion/media";
import { loadFont } from "@remotion/google-fonts/BricolageGrotesque";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";

export const sans = loadFont("normal", { weights: ["700", "800"], subsets: ["latin"] }).fontFamily;

export const color = {
  ink: "#1E1B26", paper: "#F7F4EC", blue: "#8CC7D6", yellow: "#FFD23F", orange: "#EE9A4D", green: "#A5D39B", dark: "#3B4250", cream: "#E9DFC8", night: "#141B3A",
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const glide = Easing.bezier(0.65, 0, 0.15, 1);
const pop = Easing.bezier(0.2, 1.6, 0.4, 1);

/** `frames` and `values` like interpolate, but always eased and never past the ends. */
export const move = (frame: number, frames: number[], values: number[], easing: (t: number) => number = glide) =>
  interpolate(frame, frames, values, { ...clamp, easing });

export const text = { position: "absolute", left: 80 } as const;

/** Words that jump in one by one. With `at` below zero they are there from the first frame. */
export const Words: React.FC<{ children: string; size: number; at?: number; fill?: string; lineHeight?: number; accent?: string; accentFill?: string }> = ({
  children, size, at = 0, fill = color.ink, lineHeight = 0.94, accent, accentFill,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ fontFamily: sans, fontWeight: 800, fontSize: size, lineHeight, letterSpacing: size > 90 ? "-0.045em" : "-0.02em", color: fill }}>
      {children.split("\n").map((line, l, lines) => (
        <div key={l} style={{ whiteSpace: "nowrap" }}>
          {line.split(" ").map((word, w) => {
            const start = at + (lines.slice(0, l).join(" ").split(" ").filter(Boolean).length + w) * 2;
            return (
              <span key={w} style={{
                display: "inline-block", marginRight: "0.22em", transformOrigin: "0% 100%", color: word === accent ? accentFill : undefined,
                opacity: frame < start ? 0 : 1, scale: String(move(frame, [start, start + 9], [0.6, 1], pop)), translate: `0 ${move(frame, [start, start + 9], [size * 0.5, 0], pop)}px`,
              }}>{word}</span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export type Camera = { x: number; y: number; zoom: number };

/** A window on a recording. The camera looks at a spot in points of the app; `zoom` is pixels per point. */
export const Shot: React.FC<{
  clip: string; points: [number, number]; from?: number; camera: Camera; box: { top: number; height: number; left?: number; width?: number };
  children?: (at: (x: number, y: number) => { left: number; top: number }) => React.ReactNode;
}> = ({ clip, points: [w, h], from = 0, camera: { x, y, zoom }, box: { top, height, left = 0, width = 1080 }, children }) => {
  const at = (px: number, py: number) => ({ left: width / 2 + (px - x) * zoom, top: height / 2 + (py - y) * zoom });
  return (
    <div style={{ position: "absolute", left, top, width, height, overflow: "hidden" }}>
      <Video src={staticFile(`clips/${clip}.mp4`)} muted trimBefore={from} style={{ position: "absolute", ...at(0, 0), width: w * zoom, height: h * zoom, maxWidth: "none" }} />
      {children?.(at)}
      {width === 1080 && height < 1000 ? <div style={{ position: "absolute", inset: 0, borderTop: `8px solid ${color.ink}`, borderBottom: `8px solid ${color.ink}` }} /> : null}
    </div>
  );
};

/** A wall with wallpaper, between two slabs of concrete. */
export const Level: React.FC<{ wall: string; children: React.ReactNode }> = ({ wall, children }) => (
  <AbsoluteFill style={{ background: `repeating-linear-gradient(90deg, rgba(0,0,0,0.045) 0 60px, transparent 60px 120px), ${wall}`, overflow: "hidden" }}>
    {children}
    {[0, 1876].map((top) => (
      <div key={top} style={{ position: "absolute", top, width: 1080, height: 44, boxSizing: "border-box", background: "#B4B2AE", borderTop: `8px solid ${top ? color.ink : "#B4B2AE"}`, borderBottom: `8px solid ${top ? "#8C8A88" : color.ink}` }} />
    ))}
  </AbsoluteFill>
);

/** A drawing of square pixels. Every letter in `rows` is a colour of `fills`, anything else is see-through. */
export const Pixels: React.FC<{ rows: string[]; fills: Record<string, string>; size: number; left: number; top: number }> = ({ rows, fills, size, left, top }) => (
  <svg viewBox={`0 0 ${rows[0].length} ${rows.length}`} width={rows[0].length * size} height={rows.length * size} shapeRendering="crispEdges" style={{ position: "absolute", left, top }}>
    {rows.flatMap((row, y) => [...row].map((c, x) => (fills[c] ? <rect key={`${x} ${y}`} x={x} y={y} width={1} height={1} fill={fills[c]} /> : null)))}
  </svg>
);

/** A black label that pops up over the bottom of a picture. */
export const Tag: React.FC<{ at: number; top?: number; size?: number; children: string }> = ({ at, top = 1500, size = 76, children }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ ...text, top, background: color.ink, padding: "14px 34px 22px 30px", opacity: frame < at ? 0 : 1, scale: String(move(frame, [at, at + 9], [0.7, 1])), transformOrigin: "0 100%" }}>
      <Words size={size} at={-30} fill={color.paper} lineHeight={1.1}>{children}</Words>
    </div>
  );
};

export const Star: React.FC<{ n: number }> = ({ n }) => {
  const frame = useCurrentFrame();
  return <div style={{ position: "absolute", left: (n * 397 + n * n * 71) % 1080, top: (n * 211 + n * n * 37) % 1150, width: 7, height: 7, background: n % 3 ? "#9AA6D8" : "#FFFFFF", opacity: (Math.floor(frame / 10) + n) % 7 ? 1 : 0.25 }} />;
};
