// Makes public/<name>.wav: the music, the sounds and the voices of a video, all on your own computer.
//   node sound.mjs          every song
//   node sound.mjs plant    only the songs with "plant" in their name
// Times are in seconds. At 120 beats a minute a beat is half a second (15 frames) and a bar two, so scenes can change on the beat.
//
// There are three ways to make a sound:
//   add()     from maths. The drums, the band and the small pixel sounds below are made with it.
//   say()     a spoken line, by voice.py (Kokoro). Kept in voice/.
//   studio()  music or a sound from a description, by studio.py (Audio Studio). Kept in studio/.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";


const rate = 48000;
let left, right, spoken, lines;
/** The songs, and the lines and sounds that still have to be made. The first time round only those are collected. */
const songs = [], missing = new Map(), unmade = new Map();
let collecting = true;
const hz = (note) => 440 * 2 ** ((note - 69) / 12);
let seed = 7;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;

/** One sound. `wave` gets the phase in turns, `shape` the loudness over time, `cut` softens it. */
const add = (at, seconds, freq, wave, shape, { gain = 0.2, pan = 0, cut = 1 } = {}) => {
  if (collecting) return;
  let phase = 0, soft = 0;
  for (let i = 0, n = Math.floor(seconds * rate), from = Math.floor(at * rate); i < n && from + i < left.length; i++) {
    const t = i / rate;
    phase += (typeof freq === "function" ? freq(t) : freq) / rate;
    soft += (wave(phase % 1) - soft) * cut;
    const v = soft * shape(t, seconds) * gain * Math.min(1, t / 0.002, (seconds - t) / 0.004);
    left[from + i] += v * (1 - Math.max(0, pan));
    right[from + i] += v * (1 + Math.min(0, pan));
  }
};
const pulse = (width) => (p) => (p < width ? 1 : -1), triangle = (p) => 4 * Math.abs(p - 0.5) - 1, sine = (p) => Math.sin(2 * Math.PI * p);
const fade = (speed) => (t) => Math.exp(-t * speed), hold = (t, n) => Math.min(1, (n - t) * 8);


/** Music or a sound from Audio Studio, described in English. Another `seed` gives another version. `skip` starts it later, `play` stops it after so many seconds. */
const studio = (at, text, { kind = "sfx", seconds = 3, bpm, seed = 1, gain = 1, skip = 0, play = seconds } = {}) => {
  const made = { kind, text, seconds, bpm, seed }, file = `studio/${kind}-${text.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50)}-${createHash("sha1").update(JSON.stringify(made)).digest("hex").slice(0, 8)}.flac`;
  if (collecting) { if (!existsSync(file)) unmade.set(file, { ...made, file }); return; }
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-ar", String(rate), "-ac", "2", "-f", "f32le", "-"], { maxBuffer: 1e8 });
  const both = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), from = Math.round(at * rate), start = Math.round(skip * rate), n = Math.min(both.length / 2 - start, Math.round(play * rate));
  const level = (0.6 * gain) / both.reduce((top, v) => Math.max(top, Math.abs(v)), 1e-6);
  for (let i = 0; i < n && from + i < left.length; i++) {
    const v = level * Math.min(1, i / (0.003 * rate), (n - i) / (0.1 * rate)); // no clicks
    left[from + i] += both[(start + i) * 2] * v; right[from + i] += both[(start + i) * 2 + 1] * v;
  }
};

/** Somebody says something. The music makes room for it. */
const say = (at, text, { voice = "af_heart", speed = 1.1, gain = 1 } = {}) => {
  const file = `voice/${voice}-${speed}-${text.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.wav`;
  if (collecting) {
    // Kokoro takes no breath between two sentences in one line. Lines that are already made keep their voice file and pass.
    if (!existsSync(file) && /[.!?…]\s+\S/.test(text)) throw new Error(`"${text}" is more than one sentence: give each its own say(), about 0.3 seconds after the last one ends`);
    if (!existsSync(file)) missing.set(file, { text, voice, speed, file });
    return;
  }
  const quiet = "silenceremove=start_periods=1:start_threshold=-45dB", raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-af",
    `${quiet},areverse,${quiet},areverse,highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=80`, "-ar", String(rate), "-ac", "1", "-f", "f32le", "-"], { maxBuffer: 1e8 });
  const voiceOver = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), from = Math.round(at * rate);
  const level = (0.17 * gain) / Math.sqrt(voiceOver.reduce((sum, v) => sum + v * v, 0) / voiceOver.length);
  voiceOver.forEach((v, i) => { if (from + i < spoken.length) spoken[from + i] += v * level; });
  lines.push({ text, from: at, to: at + voiceOver.length / rate });
};
/** Nobody talks through somebody else or past the end, and the music is at a third while they talk. */
const makeRoom = (name, length) => {
  lines.sort((a, b) => a.from - b.from).forEach(({ text, from, to }, i) => {
    // LINES=1 npm run sound: when every line starts and ends, to find silences where nothing happens.
    if (process.env.LINES) console.log(`${name}  ${from.toFixed(2)}-${to.toFixed(2)}  ${i ? `(${(from - lines[i - 1].to).toFixed(2)} s quiet)  ` : ""}${text}`);
    const limit = lines[i + 1]?.from ?? length;
    if (to > limit) throw new Error(`${name}: "${text}" lasts until ${to.toFixed(2)}, but has to be over at ${limit.toFixed(2)}`);
    for (let s = Math.max(0, Math.floor((from - 0.12) * rate)); s < Math.min(left.length, (to + 0.2) * rate); s++) {
      const t = s / rate, room = 1 - 0.66 * Math.max(0, Math.min(1, (t - from + 0.12) / 0.12, (to + 0.2 - t) / 0.2));
      left[s] *= room; right[s] *= room;
    }
  });
};

/** A song of so many seconds, for public/<name>.wav. */
const song = (name, length, play) => songs.push([name, length, play]);
const record = (name, length, play) => {
  [left, right, spoken, lines, seed] = [new Float64Array(rate * length), new Float64Array(rate * length), new Float64Array(rate * length), [], 7];
  play();
  makeRoom(name, length);
  const samples = left.length;
  const bytes = Buffer.alloc(44 + samples * 4);
  bytes.write("RIFF", 0); bytes.writeUInt32LE(bytes.length - 8, 4); bytes.write("WAVEfmt ", 8); bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(2, 22);
  bytes.writeUInt32LE(rate, 24); bytes.writeUInt32LE(rate * 4, 28); bytes.writeUInt16LE(4, 32); bytes.writeUInt16LE(16, 34); bytes.write("data", 36); bytes.writeUInt32LE(samples * 4, 40);
  for (let i = 0; i < left.length; i++) [left, right].forEach((side, c) => bytes.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Math.tanh(side[i] * 0.8) + spoken[i])) * 32000), 44 + i * 4 + c * 2));
  writeFileSync("public/raw.wav", bytes);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", "public/raw.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", `public/${name}.wav`]);
  rmSync("public/raw.wav");
};

// The band
const kick = (at, gain = 0.75) => add(at, 0.22, (t) => 48 + 130 * Math.exp(-t * 38), sine, fade(15), { gain });
const snare = (at) => { add(at, 0.16, 1, noise, fade(24), { gain: 0.24, cut: 0.55 }); add(at, 0.09, 190, triangle, fade(30), { gain: 0.3 }); };
const hat = (at, gain = 0.06) => add(at, 0.04, 1, () => { const n = noise(); return n; }, fade(90), { gain, pan: 0.25 });
/** Drums, bass and quick broken chords, one chord a bar. `quiet` says when nobody plays. */
const band = (from, to, { chords, roots, beat = 0.5, drums = 1, arp = 1, quiet = () => false }) => {
  for (let b = 0; from + b * beat < to - 0.01; b++) {
    const at = from + b * beat, bar = Math.floor(b / 4) % chords.length, chord = chords[bar], half = beat / 2;
    if (quiet(at)) continue;
    const level = (v) => (typeof v === "function" ? v(at) : v);
    if (level(drums)) { kick(at, 0.75 * level(drums)); if (b % 2) snare(at); hat(at, 0.05); hat(at + half, 0.09); }
    for (const k of [0, half]) add(at + k, half * 0.9, hz(roots[bar] + (k && b % 4 === 3 ? 12 : 0)), triangle, fade(5), { gain: 0.42 });
    if (level(arp)) for (let s = 0; s < 4; s++) add(at + (s * beat) / 4, 0.12, hz(chord[(b * 4 + s) % 3] + 12 * (1 + (s % 2))), pulse(0.25), fade(16), { gain: 0.06 * level(arp), pan: s % 2 ? 0.5 : -0.5, cut: 0.4 });
  }
};
/** Notes as [note, beat, length in beats]. */
const tune = (from, notes, { beat = 0.5, until = Infinity, gain = 0.085 } = {}) => {
  for (const [note, b, long] of notes) if (from + b * beat < until) add(from + b * beat, long * beat - 0.02, (t) => hz(note) * (1 + 0.004 * Math.sin(t * 36) * Math.min(1, t * 4)), pulse(0.5), fade(2.4), { gain, cut: 0.3 });
};
const finish = (at, notes) => { kick(at); for (const note of notes) add(at, 1.4, hz(note), note < 50 ? triangle : pulse(0.5), fade(2.2), { gain: note < 50 ? 0.3 : 0.05, cut: note < 50 ? 1 : 0.25 }); };

// Small sounds
const ding = (at) => { for (const [n, d] of [[88, 0], [84, 0.11]]) add(at + d, 0.5, hz(n), sine, fade(8), { gain: 0.15 }); };
const whoosh = (at, up) => add(at, 0.5, 1, noise, (t) => Math.sin(Math.PI * Math.min(1, t / 0.5)) ** 2, { gain: up ? 0.3 : 0.2, cut: 0.1 });
const click = (at) => { add(at, 0.03, 1, noise, fade(160), { gain: 0.5 }); add(at + 0.07, 0.03, 1, noise, fade(200), { gain: 0.3 }); };
const rise = (at, notes) => notes.forEach((n, i) => add(at + i * 0.055, 0.16, hz(n), pulse(0.25), fade(12), { gain: 0.12, cut: 0.5 }));
const pop = (at, note = 72) => add(at, 0.1, (t) => hz(note) * (1 + 5 * t), sine, fade(26), { gain: 0.3 });
const thud = (at) => { add(at, 0.5, (t) => 45 + 120 * Math.exp(-t * 25), sine, fade(8), { gain: 1 }); add(at, 0.12, 1, noise, fade(35), { gain: 0.4, cut: 0.2 }); };

// The example. Heart tells it, and Puck is the plant.
const heart = (at, text) => say(at, text, { voice: "af_heart", speed: 1.15 }), puck = (at, text) => say(at, text, { voice: "am_puck", speed: 1.1 });

song("plant-pal", 14, () => {
  const sunny = (at, until) => studio(at, "Happy indie pop in D major with ukulele strums, glockenspiel melody, hand claps, round bass and light bouncy drums, sunny and friendly mood.",
    { kind: "music", seconds: 30, bpm: 120, seed: 1, gain: 2.4, skip: 7.69 + at, play: until - at }); // beat.py says that a bar starts at 1.69, so also at 7.69
  sunny(0, 7.05); whoosh(3); pop(3.3, 74);
  whoosh(7); thud(7); // the cactus: no music, only the wind
  studio(7, "Lonely desert wind blowing over dry sand, soft whistling gusts, wide open outdoor space, quiet", { seconds: 4, gain: 0.6, play: 3 });
  whoosh(10, true); sunny(10, 13.05); rise(10.9, [74, 78, 81, 86]); finish(13, [38, 50, 62, 66, 69, 74]);
  heart(0.3, "My plants text me now."); puck(3.5, "Hi! I'm thirsty."); heart(5.2, "Every day."); heart(7.6, "Only the cactus never calls."); heart(10.4, "This video is made with code. All of it.");
});

for (const [, , play] of songs) play();
if (missing.size) execFileSync("uv", ["run", "--python", "3.12", "--with", "kokoro-onnx", "--with", "soundfile", "voice.py"], { input: JSON.stringify([...missing.values()]), stdio: ["pipe", "inherit", "inherit"] });
const python = `${process.env.AUDIO_STUDIO ?? `${homedir()}/audio-studio-mcp`}/.venv/bin/python`;
if (unmade.size && !existsSync(python)) throw new Error(`Audio Studio is not in ${python}. The README says how to install it, or use band() and add() instead of studio().`);
if (unmade.size) execFileSync(python, ["studio.py"], { input: JSON.stringify([...unmade.values()]), stdio: ["pipe", "inherit", "inherit"] });
collecting = false;
const only = process.argv[2]; // node sound.mjs plant: only the songs with "plant" in their name
for (const [name, length, play] of songs) if (!only || name.includes(only)) record(name, length, play);
