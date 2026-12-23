# The 3D desk

The model on the home page, built in Blender from scripts. Every device has its real size, only the desk is wider (140 cm, mine is 120). Positions come from photos of the desk.

| File          | What it does                                                                                        |
| ------------- | --------------------------------------------------------------------------------------------------- |
| `devices.py`  | The desk, monitors, speakers, keyboards and so on, in centimetres                                   |
| `glove80.py`  | The split keyboard, key by key                                                                      |
| `shapes.py`   | Helpers for boxes, spun shapes, cables and lettering                                                |
| `textures.py` | Draws the desk mat, mouse pad, parquet and vents                                                    |
| `build.py`    | Puts it together in Blender, sets the light, bakes it                                               |
| `check.py`    | Stops the build if a part touches nothing, a cable has a loose end or a face is inside out          |
| `pack.py`     | Compresses the result into `public/desk`, copies the speaker script for the code on the top monitor |

To change something, edit `devices.py` and rebuild. It takes about two minutes. Needs Blender 5.3, Python with NumPy and Pillow, and an NVIDIA card.

```bash
W=/tmp/desk
python3 textures.py $W/tex
blender -b --factory-startup -P build.py -- $W bake 4096 1024
python3 pack.py $W
```

To look at it without baking, give a camera position, the point it looks at, the angle of view and a name. This saves `/tmp/desk/front.png`:

```bash
blender -b --factory-startup -P build.py -- $W preview 0,150,130 0,103,-10 75 front
```

There is no public 3D model of the two keyboards. The keys of the [Redragon K535 Apas](https://redragon.ru/product/apas) and the [MoErgo Glove80](https://www.moergo.com/pages/glove80-technical-specification) were measured from product photos, scaled to the official sizes.

The floor is a photo, [Herringbone Parquet](https://polyhaven.com/a/herringbone_parquet) from Poly Haven (CC0). `textures.py` downloads it once.

The light and shadow are baked into `light-*.webp`, so the page needs no lamps. After moving anything, retake `desk.webp`, `desk-upright.webp`, `keyboards.webp`, `desk-front.webp` and `public/og.jpg` too: they are screenshots of the page, shown while the 3D loads and on devices that keep the pictures.

`wall.webp` is the same view without the desk, taken 3200 × 900 so it fits every window. The page opens with it, and then dots build the desk (`src/components/desk/intro.ts`). Retake it when the wall, the floor or the first camera position changes: keep `time` at 0 in `intro.ts` and hide the text. `build.py -- $W empty 1024` bakes only the light of that empty room.

`desk-upright.webp` and `wall-upright.webp` are the same two views for phones and upright tablets. They are square and one and a half times as wide as the 3D view, so they fit every size. To retake them, make these changes for a moment and take the top 800 × 800 of a window of 800 × 1100 at twice the sharpness: `zoomFor` returns `aspect / 1.5` and `DESK_DOWN` is 0 in `stops.ts`, `--desk-height` is `100vw` in `globals.css`. Give changed pictures a new name, because the old ones stay in caches.

Phones load the `-small.webp` files, which `pack.py` makes too.
