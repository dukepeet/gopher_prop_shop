# Working on Gopher Prop Shop

For whoever picks this up next, with or without the chats it was built in. The README covers what the generator does, the files and the interface for writing a prop. This file covers how to add things, what has been decided, and what isn't obvious from the code.

## Adding a prop

1. Read *Writing a prop* in the README and the nearest existing prop. The coffee mug is the smallest for the standing gopher, the piano for the seated one.
2. Write it in the `src/props-*.js` file of its group. A new file also needs a line in `src/props.json`, which sets the loading order for the page, the renderer and the checks.
3. Look at it, at both ends of every slider and with each option:

   ```sh
   node src/render.js out my-prop my-prop:size=115,look=you
   python3 tools/grid.py out/my-prop.svg out/my-prop.png 1.5 40                  # with a grid, needs rsvg-convert
   python3 tools/grid.py out/my-prop.svg out/hand.png 3 20 100 280 260 420       # a detail, closer
   ```

4. Rebuild and check:

   ```sh
   python3 tools/build_page.py src index.html
   node tools/check_props.js --against HEAD            # before committing: nothing broken, no other prop changed by accident
   python3 tools/check_page.py                         # the page in a browser, needs playwright
   ```

5. Update the prop count and list in the README. If a prop's drawing changed and it has a file in `examples/`, render that again.

`index.html` is built but committed, because GitHub Pages serves it from `main`: a push there publishes it.

## Decisions

- **One public generator.** It takes private input files; there is no second, personal version of the app. Props modelled on things the owner has, such as his guitars, never go in this repo. They live in a private one and are loaded with *Load your own props…* or `GOPHER_EXTRA_PROPS`.
- **Prop files run as code, so only the visitor loads them.** They pick a file or paste an address; a link to the page never loads one by itself. The page also never asks for or keeps a GitHub token: any prop file could read it. Private files come in through the temporary address GitHub's *Raw* button gives; what is kept for *Reload* is the address without its token.
- **Generic designs.** No logos, mascots, wordmarks, headstock outlines or copies of a maker's layout. A recognisable type is fine: a single-cut guitar, a patchable synth, a ship's wheel for Helm.
- **Label what people may not recognise.** The ship's wheel has a "helm" plate because the word is little known in Hungary, so the joke was lost. Lettering is drawn as strokes, not set in a font, so it looks the same everywhere. `GLYPHS` in `props-devops.js` only has the letters used so far.
- **The source drawings set the style.** Flat colours, thick dark outlines, a few pale highlights. Extras such as lights go in only where they suit it.
- **Use the source's own parts where it has them.** Egon Elbre's drawings supply both gophers, the headphones, the gamepad and the piano.
- **The eyes follow the prop.** Every prop gives a `look` point, and `face` can set its usual eyelids.

## Things that aren't obvious

**The standing gopher.** The belly runs from about x 65 to 350 for y 240 to 400, and a held prop sits around (206–236, 318–352). Anything standing beside it starts at about x 370, with the floor near y 486.

- The near hand comes in from the left: base about 35 left of the tip and 12 above it, width 19.5.
- The far hand comes in from the right: base about 35 right of the tip and 9 above it, width 18.5, `flip: true`. To reach for something on the right, start it at about x 350 and leave `flip` out.
- For hats, `GopherGen.headTop(x)` gives the crown's height.
- Clothes go over the body in `prop`, a few units outside its outline (see `BODY` in `props-space.js`), with a sleeve for the tail. If they need gloves, hide both hands and draw arms in `top`, as the space suit does.

**The seated gopher** faces right and away from us.

- The small cream shape low on its left is its **tail**, not a hand. It belongs to the figure, so nothing should hide it.
- The left hand is out of sight behind the body in the source, and can stay there.
- Only one eye shows, so the eyelids do less.
- No source drawing has headphones from behind; `extract_seated.py` draws them.

**Drawing.**

- Numbers are rounded to two decimals, so don't write paths in 0–1 units and scale them up.
- A clip path used inside a transformed group is in that group's units. Don't transform it again.
- Ids must be unique within a drawing, including when one prop reuses another's parts.
- Prop files are inlined into the page, so they can't contain `<script`, `</script` or `<!--`. The build refuses them.

**Shared parts**, all on `GopherGen`: `strings` (the guitar builder), `mug`, `musicNote`, `gaming` (the laptop and the little game), `screens` (a picture on a screen seen at an angle). A file that uses one while loading must come after it in `props.json`.

`src/base-data.js` and `src/base-seated.js` are generated. Change the scripts in `tools/`, not the files.

## Rejected

- **`computer/gamer` as another figure:** it is the same front-facing gopher with a gamepad in its hands. Only the gamepad was worth taking.
- **`power-to-the-masses` and `power-to-the-linux` for a view from behind:** the gopher is tiny and part of a scene. `arts/upright` does the job.
- **`network-side` as a side view:** despite the name, it is a front three-quarter view.
- **The Docker whale drawings:** the whale is Docker's mascot.
- **Turning the laptop round so its lid faces us:** it hides the game, which is the fun part.
- **"Both hands on the keys" for the piano:** the left hand can't be seen from behind, so there is nothing to switch.
- **PNG or JPEG downloads at print resolution:** not wanted on the page.
