# AI ethics. Who gets a say?

A 60-minute AI ethics lesson built on true stories, room votes and a puzzle about fairness, told as one continuous chalk drawing. The writing starts on a classroom board, floods the room, leaves through the window, runs down a street at dusk and crosses a river at night.

**Open it: https://saiharshilk.github.io/ai-ethics-course/**

`index.html` is the whole lesson in one file. It works offline.

## Lessons

| Lesson | Slides | Plan | Printables |
|---|---|---|---|
| 1. Who gets a say? | [Open](https://saiharshilk.github.io/ai-ethics-course/) | [Script](https://saiharshilk.github.io/ai-ethics-course/library/teaching-script.html) | [Cards and signs](https://saiharshilk.github.io/ai-ethics-course/library/cards.html) |
| 2. Who pays the price? | [Open](https://saiharshilk.github.io/ai-ethics-course/lesson-2/) | [Lesson plan](https://saiharshilk.github.io/ai-ethics-course/lesson-2/lesson-plan.html) | [Role cards](https://saiharshilk.github.io/ai-ethics-course/lesson-2/cards.html) |

Both lessons use the same 3D world and engine. Lesson 2's own words, drawings and settings are in `lesson-2/src/`. The words appear in both `lesson-2/src/slides.json` and `lesson-2/lesson-plan.md`, so change both.

## Present it

Open the page and press **F** for fullscreen, then **→** to begin.

| Key | What it does |
|---|---|
| → or Space | Writes the next part. Press again while it's writing to speed it up. |
| ← | Goes back |
| N | Speaker notes |
| O | All slides |
| M | Mute |

Try it on the computer you'll present from first. If 3D graphics aren't available, it shows plain slides with the same words.

## What's here

| Path | What it is |
|---|---|
| `index.html` | The finished lesson, which GitHub Pages serves |
| `blender/models/*.blend` | The 3D scenes, ready to open in Blender 5 |
| `blender/*.py` | The scripts that model the scenes and save their lighting into textures |
| `teaching-script.md` | The full script with timing, activities and sources |
| `library-src/` | The source of the library website |
| `src/slides.json` | The words and speaker notes |
| `src/story.js` | Where each part is written, the drawings and the camera moves |
| `src/main.js`, `glsl.js`, `chalk.js`, `shapes.js`, `audio.js` | The browser engine, shaders, chalk, dust shapes and sound |
| `library/` | The built Coworkshop website for Burch Library, with the slides and teaching script |
| `build.py` | Packs everything into `index.html` |

## Change the words, timing or drawings

You need Python 3 and Node. In a folder outside this repo, run `npm install three esbuild`. Then, from this repo:

```bash
python3 build.py index.html /path/to/that/folder index.html
```

This reuses the 3D scenes already inside `index.html`. The title slide's words are in `src/story.js`.

For lesson 2, edit `lesson-2/src/` and run:

```bash
LESSON=lesson-2 python3 build.py lesson-2/index.html /path/to/that/folder lesson-2/index.html
```

## Change the 3D scenes

The scripts are the source, and the `.blend` files are saved copies. Edits made only in a `.blend` don't reach the page.

Install Blender's Python module with `pip install bpy pillow`, edit the scripts, then bake. A full bake takes about 45 minutes on 4 CPU cores. `CHALK_SCALE=.25` makes a quick draft.

```bash
cd blender
export CHALK_OUT=$PWD/../bakes CHALK_SCALE=1 CHALK_SPP=64
mkdir -p "$CHALK_OUT"
python skyline.py
python classroom.py bake
for part in yard street river; do python outside.py $part bake; done
cd ..
python build.py bakes /path/to/that/folder index.html
```

To refresh a `.blend`: `python classroom.py save models/classroom.blend`, or `python outside.py yard save models/schoolyard.blend`.

## Credits

Lettering: EMS Delight by Sheldon B. Michaels, a single-line version of Delius, under the SIL Open Font License 1.1 (`src/OFL.txt`). Engine: three.js, MIT.
