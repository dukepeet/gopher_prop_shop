# Gopher Prop Shop

Hand the Go gopher a prop, tune it, take the SVG.

<p>
  <img src="examples/electric-guitar.svg" alt="Gopher with an electric guitar" width="190">
  <img src="examples/patch-synth.svg" alt="Gopher with a patchable synth" width="190">
  <img src="examples/painting.svg" alt="Gopher with a paintbrush and palette" width="190">
  <img src="examples/microphone.svg" alt="Gopher with a microphone" width="190">
</p>
<p>
  <img src="examples/console.svg" alt="Gopher playing on a console, a TV beside it" width="250">
  <img src="examples/gaming-desk.svg" alt="Gopher at a gaming desk, seen from behind" width="250">
  <img src="examples/piano.svg" alt="Gopher at an upright piano, seen from behind" width="250">
</p>
<p>
  <img src="examples/helm.svg" alt="Gopher in a captain's hat at a ship's wheel, shipping containers stacked behind" width="250">
  <img src="examples/server-rack.svg" alt="Gopher plugging a cable into a server rack" width="250">
  <img src="examples/pipeline.svg" alt="Gopher with a coffee, pointing at a pipeline dashboard" width="250">
</p>
<p>
  <img src="examples/space-suit.svg" alt="Gopher in a white and orange space suit, planting a flag on the moon" width="380">
</p>

**Try it:** <https://dukepeet.github.io/gopher_prop_shop/>

Or download [`index.html`](index.html) and open it in a browser. It is one self-contained file with no build step and no server.

## What it does

- Twenty props in six groups:
  - **Guitars:** acoustic, electric, bass and ukulele.
  - **Band:** snare drum, keyboard, microphone, a patchable synth and a piano.
  - **Everyday:** laptop, coffee mug, book and painting.
  - **Gaming:** gaming laptop, gaming desk and a console with a flat-screen or retro TV.
  - **DevOps:** a ship's wheel (a helm, as its brass nameplate says) with stacked containers and a captain's hat, a server rack being patched, and a pipeline dashboard that can be green, deploying or failed.
  - **Space:** a space suit with a bubble helmet and a backpack, planting a flag on the moon, flying, or on its own.
- Two gophers to put them on. The standing one faces you and holds the prop. The seated one is seen from behind on a stool, at whatever it plays: the piano and the gaming desk use it.
- Each prop has its own options. All have a colour, most of the ones it holds have size and tilt, and some have extras such as headphones, patch cables, a beret or music notes.
- You can load prop files of your own, which stay on your machine (see **Your own props**).
- The gopher's hands are re-posed for every prop. Its eyes look at what it is doing, or at you, and its eyelids can be open, focused or dreamy. That includes the one eye the seated gopher shows.
- You can download a layered SVG (it opens in Inkscape with named layers) or a PNG, or copy the SVG.

## How it works

| File | What it holds |
|---|---|
| `src/base-data.js` | The standing gopher from [egonelbre/gophers](https://github.com/egonelbre/gophers) (`vector/party/music.svg`), cut down to the paths needed to redraw it. The hands, pupils and eye shapes are kept separately so they can move. The headphones come from `vector/computer/music.svg` and are fitted to this head. The console's gamepad comes from `vector/computer/gamer.svg`. |
| `src/base-seated.js` | The seated gopher, seen from behind, from `vector/arts/upright.svg`, kept the same way, with the piano it was drawn at. The headset seen from behind is drawn by the extraction script, as no source drawing has one. |
| `src/engine.js` | Builds the SVG: layers, hand poses, gaze, eyelids, shadows and canvas fitting. It runs in the browser and in Node. |
| `src/props-*.js` | One builder per prop. The stringed instruments share one builder, with fret spacing in equal temperament. `src/props.json` lists the files in loading order. |
| `src/page.html` | The page template. |
| `tools/build_page.py` | Inlines the scripts into the template to make `index.html`. |
| `tools/extract_base.py`, `tools/extract_seated.py` | Regenerate `src/base-data.js` and `src/base-seated.js` from a checkout of egonelbre/gophers. |
| `tools/check_props.js`, `tools/check_page.py` | Look for broken drawings across every prop's options, and try the built page in a browser. |
| `tools/grid.py` | Renders an SVG to PNG with a coordinate grid, for placing things. |
| `CLAUDE.md` | Notes for working on this: how to add a prop, what has been decided and why. |

## Building

```sh
python3 tools/build_page.py src index.html          # rebuild the page
node src/render.js out                               # every prop as an SVG file
node src/render.js out electric-guitar:colour=#2f6fb3,tilt=12,look=you
node tools/check_props.js                            # broken drawings, across every option
python3 tools/check_page.py                          # the page in a browser, needs playwright
python3 tools/extract_base.py path/to/egonelbre/gophers src/base-data.js       # needs lxml and numpy
python3 tools/extract_seated.py path/to/egonelbre/gophers src/base-seated.js   # needs lxml
```

## Your own props

The page can take props that aren't in this repo, such as your own instruments, without them ever being published.

1. Write a prop file: a script that calls `GopherGen.addProp` (see below). Keep it wherever you like, such as a private repo.
2. In the page, choose **Load your own props…** under the picker and pick the file, or paste its address into the box below. Its props appear as their own group.

An address can be the page of a file on GitHub, such as `https://github.com/you/your-repo/blob/main/my-props.js`, or any `https://` address whose site lets other pages read it. For a file in a private repo, open it on GitHub, choose **Raw** and paste the address of the page you land on: it holds a token that works for a short time. The page links you there if you paste the normal address.

When a prop file has changed, use **Reload** next to its name. A file from an address is fetched again; one you picked has to be picked again, as a page can't open files by itself. For a private file the page links you to the new address it needs. GitHub can take five minutes to pass on a change.

The file runs in your browser only and nothing is uploaded. The page keeps the file and the address it came from, but never a token. The browser remembers it for your next visit, and **Remove** forgets it. It runs as code in the page, so load only files you wrote or trust.

You can also build your props into a local copy of the page, or render them from the command line:

```sh
python3 tools/build_page.py src my-index.html path/to/my-props.js
GOPHER_EXTRA_PROPS=path/to/my-props.js node src/render.js out
```

### Writing a prop

A prop is a call to `GopherGen.addProp` with:

- an `id`, a `name` and a `group`;
- its `controls` (colour, range, toggle or choice);
- a `build(options)` function;
- optionally `base: 'seated'`, to put it in front of the seated gopher instead of in the standing one's hands, and a `title` such as `'Gopher at the piano'`.

`build` returns:

- `prop`: the drawing;
- optionally `back` and `top`: layers behind the gopher and above everything;
- `silhouette`: shapes that cast a shadow on the belly;
- `hands`: a pose for each hand, as a base and a tip point, or `'rest'` (the source drawing's pose), or `'hidden'`;
- `look`: the point the eyes should aim at;
- optionally `headphones: true`.

The coffee mug in `src/props-everyday.js` is the shortest example. On the seated gopher everything the prop draws sits behind it, and the piano in `src/props-play.js` is the shortest example there. Stringed instruments can reuse the guitar builder through `GopherGen.strings`: give `GopherGen.strings.reg` a spec like the ones in `src/props-strings.js`. A prop with the same `id` as an existing one replaces it.

## Credits and licence

- The Go gopher was designed by [Renee French](https://reneefrench.blogspot.com/) and is licensed under [Creative Commons Attribution 4.0](https://go.dev/blog/gopher). Credit her when you use the images.
- The gopher drawings this builds on are by [Egon Elbre](https://github.com/egonelbre/gophers), released under CC0. So are the piano and the gamepad.
- The other instruments and props are generic designs drawn in code. They carry no maker's logos, headstock shapes or inlays.
- The code in this repository is under the [MIT licence](LICENSE).
