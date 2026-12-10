# Gopher Prop Shop

Hand the Go gopher a prop, tune it, take the SVG.

<p>
  <img src="examples/electric-guitar.svg" alt="Gopher with an electric guitar" width="190">
  <img src="examples/patch-synth.svg" alt="Gopher with a patchable synth" width="190">
  <img src="examples/painting.svg" alt="Gopher with a paintbrush and palette" width="190">
  <img src="examples/microphone.svg" alt="Gopher with a microphone" width="190">
</p>

**Try it:** <https://dukepeet.github.io/gopher_prop_shop/>

Or download [`index.html`](index.html) and open it in a browser. It is one self-contained file with no build step and no server.

## What it does

- Thirteen props in three groups:
  - **Guitars:** acoustic, electric, bass and ukulele.
  - **Band:** snare drum, keyboard, microphone and a patchable synth.
  - **Everyday:** laptop, gaming laptop, coffee mug, book and painting.
- Each prop has its own options. All have colour and size, most have tilt, and some have extras such as headphones, patch cables, a beret or music notes.
- You can load prop files of your own, which stay on your machine (see **Your own props**).
- The gopher's hands are re-posed for every prop. Its eyes look at what it is doing, or at you, and its eyelids can be open, focused or dreamy.
- You can download a layered SVG (it opens in Inkscape with named layers) or a PNG, or copy the SVG.

## How it works

| File | What it holds |
|---|---|
| `src/base-data.js` | The gopher from [egonelbre/gophers](https://github.com/egonelbre/gophers) (`vector/party/music.svg`), cut down to the paths needed to redraw it. The hands, pupils and eye shapes are kept separately so they can move. The headphones come from `vector/computer/music.svg` and are fitted to this head. |
| `src/engine.js` | Builds the SVG: layers, hand poses, gaze, eyelids, shadows and canvas fitting. It runs in the browser and in Node. |
| `src/props-*.js` | One builder per prop. The stringed instruments share one builder, with fret spacing in equal temperament. |
| `src/page.html` | The page template. |
| `tools/build_page.py` | Inlines the scripts into the template to make `index.html`. |
| `tools/extract_base.py` | Regenerates `src/base-data.js` from a checkout of egonelbre/gophers. |

## Building

```sh
python3 tools/build_page.py src index.html          # rebuild the page
node src/render.js out                               # every prop as an SVG file
node src/render.js out electric-guitar:colour=#2f6fb3,tilt=12,look=you
python3 tools/extract_base.py path/to/egonelbre/gophers src/base-data.js   # needs lxml and numpy
```

## Your own props

The page can take props that aren't in this repo, such as your own instruments, without them ever being published.

1. Write a prop file: a script that calls `GopherGen.addProp` (see below). Keep it wherever you like, such as a private repo.
2. In the page, choose **Load your own props…** under the picker and pick the file. Its props appear as their own group.

The file runs in your browser only and nothing is uploaded. The browser remembers it for your next visit, and **Remove** forgets it. It runs as code in the page, so load only files you wrote or trust.

You can also build your props into a local copy of the page, or render them from the command line:

```sh
python3 tools/build_page.py src my-index.html path/to/my-props.js
GOPHER_EXTRA_PROPS=path/to/my-props.js node src/render.js out
```

### Writing a prop

A prop is a call to `GopherGen.addProp` with:

- an `id`, a `name` and a `group`;
- its `controls` (colour, range, toggle or choice);
- a `build(options)` function.

`build` returns:

- `prop`: the drawing;
- optionally `back` and `top`: layers behind the gopher and above everything;
- `silhouette`: shapes that cast a shadow on the belly;
- `hands`: a pose for each hand, as a base and a tip point, or `'rest'`;
- `look`: the point the eyes should aim at;
- optionally `headphones: true`.

The coffee mug in `src/props-everyday.js` is the shortest example. Stringed instruments can reuse the guitar builder through `GopherGen.strings`: give `GopherGen.strings.reg` a spec like the ones in `src/props-strings.js`. A prop with the same `id` as an existing one replaces it.

## Credits and licence

- The Go gopher was designed by [Renee French](https://reneefrench.blogspot.com/) and is licensed under [Creative Commons Attribution 4.0](https://go.dev/blog/gopher). Credit her when you use the images.
- The gopher drawing this builds on is by [Egon Elbre](https://github.com/egonelbre/gophers), released under CC0.
- The instruments and other props are generic designs drawn in code. They carry no maker's logos, headstock shapes or inlays.
- The code in this repository is under the [MIT licence](LICENSE).
