<div align="center">

<img src="docs/icon.png" width="112" alt="">

# Pixel Video Kit

**Make short upright videos with code: the pictures, the music, the sounds and the voices.**

For Reels, TikTok and Shorts. No camera, no microphone and no subscription. Everything is made on your own computer.

[Try it](#try-it) · [How a video is built](#how-a-video-is-built) · [Make your own](#make-your-own) · [Good to know](#good-to-know) · [Donate](#buy-the-cactus-a-drink)

</div>

![Four scenes of the example: plants that send messages, a thirsty plant, a cactus that never calls, and the words Made with code, all of it](docs/scenes.png)

## Try it

<img src="docs/plant-pal.gif" align="right" width="240" alt="The example video, moving">

You need [Node](https://nodejs.org) 20.19 or newer. The example and its sound are included.

```bash
git clone https://github.com/maurocl2004-arch/pixel-video-kit.git
cd pixel-video-kit
npm install
npm run dev
```

That opens a preview in your browser. Press the space bar to play it.

To make the video file, run `npm run render`. It ends up in `out/plant-pal.mp4`, 1080 by 1920 pixels.

The example is an advert of 14 seconds for Plant Pal, an app that does not exist.
[Watch it with sound](docs/plant-pal.mp4): here you only see it move.

<br clear="both">

## How a video is built

![The example on a timeline: four scenes, five spoken lines, and the music that stops for the cactus and comes back for the end](docs/sound.png)

**The beat decides.** The music has 120 beats a minute and the video 30 frames a second, so a beat is exactly 15 frames. Every scene
lasts a number of beats, and that is why the cuts feel right.

**The pictures are web pages.** A scene is a bit of React, and [Remotion](https://www.remotion.dev) turns it into video. Words jump in
one by one, a camera moves over a screen recording, and the cactus is a drawing of letters in the code.

**The voices are made on your computer** by [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). The music gets softer by itself when
somebody talks, and you get a message when a line does not fit.

**The music and sounds come from a description.** "Happy indie pop with ukulele strums" is enough for
[Audio Studio](https://github.com/kanaworksai-hue/audio-studio-mcp). Or leave it out, and use the drums, bass and pixel sounds that
`sound.mjs` makes from nothing but maths.

## Make your own

![The preview: the scene with the cactus in the middle, and the timeline below](docs/preview.png)

| I want to change | Look in |
| --- | --- |
| What you see, and how long | `src/PlantPal.tsx` |
| The building blocks: words, labels, recordings, pixel drawings | `src/parts.tsx` |
| What you hear, and when | `sound.mjs` |
| The screen recording | `public/clips` |

After a change in `sound.mjs`, run `npm run sound`. It only makes what is new, and keeps it in `voice` and `studio`.

### Let somebody talk

You need [ffmpeg](https://ffmpeg.org) and [uv](https://docs.astral.sh/uv/) (on a Mac: `brew install ffmpeg uv`). The first time, it
downloads the voices.

```js
say(0.3, "My plants text me now.", { voice: "af_heart", speed: 1.15 });
```

The number is the second it starts on. There is a [list of voices](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md).

One sentence per line: Kokoro takes no breath between two sentences in one line, so `sound.mjs` stops at a new line with two.
Give the next sentence its own `say()`, about 0.3 seconds after the first one ends. `LINES=1 npm run sound` shows when every line
starts and ends, and how long it is quiet in between: say each line when it happens on screen, and leave no long silence where
nothing happens.

### Music without installing anything else

```js
song("my-video", 8, () => {
  band(0, 6, { chords: [[60, 64, 67], [57, 60, 64], [57, 60, 65], [59, 62, 67]], roots: [36, 33, 29, 31] });
  whoosh(3); ding(3.4);
  finish(6, [36, 48, 60, 64, 67, 72]);
});
```

This makes `public/my-video.wav`. The notes are numbers: 60 is the C in the middle of a piano.

### Music from a description

This needs a Mac with Apple silicon and about 4 GB of space. The kit was tested with this version of Audio Studio:

```bash
git clone https://github.com/kanaworksai-hue/audio-studio-mcp ~/audio-studio-mcp
git -C ~/audio-studio-mcp checkout 1ae03be
~/audio-studio-mcp/install.sh --model sm-music,sm-sfx
```

```js
studio(0, "Sneaky comedy music with pizzicato strings and finger snaps.", { kind: "music", seconds: 20, bpm: 120 });
studio(7, "Lonely desert wind blowing over dry sand.", { seconds: 4 });
```

It does not always listen. Another `seed` gives another version, so make a few and measure them:

```bash
~/audio-studio-mcp/.venv/bin/python beat.py studio/*.flac
```

`beat.py` tells you which ones really keep 120 beats a minute, when the first bar starts, and in which key they are. With `skip` you
start the music on a bar, and with `play` you stop it for a silence.

## Good to know

- **It was made and tested on a Mac.** The pictures, the voices and the band should also work on Windows and Linux, but nobody tried.
- **Tell people that the voice is made by AI.** Instagram, TikTok and YouTube have a label for that.
- **Other licenses.** Remotion is free for individuals and companies of up to three people, and
  [paid above that](https://www.remotion.dev/license). The model of Audio Studio has the
  [Stability AI Community License](https://huggingface.co/stabilityai/stable-audio-3-optimized/blob/main/LICENSE.md): free below a
  million dollars a year, and you have to register if you earn money with it.

## Buy the cactus a drink

Pixel Video Kit is free and stays free. If it saves you a day of editing or makes you smile, you can buy me a coffee. The cactus won't
call to thank you, but I will be happy.

<!-- donate -->

<img src="docs/donate.png" width="600" alt="A QR code for your banking app. The name and the account number are below.">

Are you reading this on your phone? Then copy the account number of mauro claessens:

```text
BE27 0018 7658 8773
```

Want a thank you? Put your GitHub name in the message of your payment, and I'll add you to the list of coffee heroes on this page.

<!-- /donate -->

## More from the same desk

- [Pixel Theater](https://github.com/maurocl2004-arch/pixel-theater): a tiny office on your Mac for every Claude Code session. The
  recording in the example comes from it.
- [Pixel Desk](https://github.com/maurocl2004-arch/pixel-desk): see your next video, your channels and what is new in your projects.

## License

[MIT](LICENSE), also for the pictures and the sound of the example.
