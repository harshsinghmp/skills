---
name: bloodmotion
description: Makes videos from HTML with the bloodmotion command, without a browser. Use when the user wants a video, motion graphics, an animated explainer, a title card, a social clip or a HyperFrames page rendered to MP4, WebM, MOV or GIF, or wants an existing film page changed and rendered again.
---

# bloodmotion

bloodmotion turns an HTML page into a film. You write the page, look at still pictures of it, fix what is wrong, and render.

If `bloodmotion --version` fails, ask the user before you install it: `curl -fsSL https://github.com/bikinmotion/bloodmotion/releases/latest/download/install.sh | sh`. Then run `bloodmotion doctor`. ffmpeg has to be installed too.

## The page

A film is a folder with an `index.html`. This one is complete:

```html
<!doctype html>
<html><head><meta charset="utf-8"><style>
html, body { margin: 0; background: #101820; }
#root { position: relative; width: 1920px; height: 1080px; overflow: hidden; }
.clip { position: absolute; inset: 0; }
h1 { position: absolute; left: 160px; top: 420px; margin: 0; font: 700 160px Inter, sans-serif; color: #fff; }
</style></head>
<body><div id="root" data-composition-id="main" data-start="0" data-width="1920" data-height="1080" data-duration="4">
  <div class="clip" id="one" data-start="0" data-duration="2" data-track-index="0"><h1>First scene</h1></div>
  <div class="clip" id="two" data-start="2" data-duration="2" data-track-index="0"><h1>Second scene</h1></div>
</div>
<script src="gsap.min.js"></script>
<script>
const tl = gsap.timeline({ paused: true });
tl.from('#one h1', { y: 80, opacity: 0, duration: 0.6, ease: 'power3.out' }, 0);
tl.from('#two h1', { y: 80, opacity: 0, duration: 0.6, ease: 'power3.out' }, 2);
window.__timelines = { main: tl };
</script></body></html>
```

- The root names the size and the length in seconds. Every scene is a `.clip` with `data-start`, `data-duration` and `data-track-index`.
- Movement belongs into one paused GSAP timeline in `window.__timelines`, under the name in `data-composition-id`. No `setTimeout`, no `Math.random()` without a seed, no `Date.now()`: every frame has to come out the same each time.
- Put every file next to the page, GSAP too: `curl -fsSLo gsap.min.js https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js`. The engine loads nothing from the network.
- Sound and clips are `<audio src="music.mp3" data-start="0" data-duration="4" data-track-index="5" data-volume="0.6">` and `<video ... muted>` with the same attributes.
- These fonts are built in: Archivo Black, EB Garamond, IBM Plex Mono, Inter, JetBrains Mono, Lato, League Gothic, Montserrat, Nunito, Open Sans, Oswald, Outfit, Playfair Display, Poppins, Roboto, Source Code Pro, Space Mono. Bring others with `@font-face`.

## The loop

1. `bloodmotion check film/ --json`. Fix everything in `errors`. `unsupported` lists what the engine cannot draw: entries whose `effect` is not `harmless` will look or sound different, so write those parts another way. `ok` and `supported` have to be true.
2. `bloodmotion snapshot film/ --review --json`. Open the pictures it names under `review.sheets` and look at them: is text cut off, does anything overlap, does each scene say what it should? `--at 1.5,3` takes single moments.
3. Fix the page and go back to 1.
4. `bloodmotion render film/ -o film.mp4 --quality draft` while you work, `--quality high` for the last one. After a change only the frames that look different are drawn again.
5. Tell the user where the film is, how long it is, and what `check` still says.

## More words

| For | Words |
|---|---|
| Other formats | `--format webm`, `mov`, `gif`, `png-sequence`. All but MP4 keep a transparent background |
| Size and rate | `--resolution 1080p`, `4k`, `portrait`, and `--fps 60` |
| A part of the film | `--start 1 --end 3` |
| One page, many films | `--variables '{"title":"Hello"}'`, or `--batch rows.json -o 'out/{name}.mp4'` |

On macOS pages with WebGL are not drawn yet, and pages with WebGPU only on Linux with x86-64. A page with WebGPU needs `data-requires-webgpu` on its root to be drawn on a machine without a graphics card, and that takes longer. On Windows the command runs inside WSL2: give it relative paths.
