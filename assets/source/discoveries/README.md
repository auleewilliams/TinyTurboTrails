# Trail discovery artwork

Each folder keeps the original built-in ImageGen output, the full text prompt
and the crop and packing recipe. The five transparent sprite sheets and two
Timbers backgrounds were generated without external reference images. Only
the packed images ship.

Run `node assets/source/discoveries/prepare.mjs quarry` from the repository
root with the project's Playwright Chromium installed. Replace `quarry` with
the folder name for another sheet. The [offline packer](prepare.mjs) uses
Chromium's high quality resampler and preserves alpha. Each row in a recipe
lists source x, y, width, height followed by destination x, y, width, height.

| Trail | Source | Prompt | Recipe | Game asset |
| --- | --- | --- | --- | --- |
| Quarry Run | [Original](quarry/original.png) | [Prompt](quarry/prompt.txt) | [Crops](quarry/sheet.json) | [Minecart](../../../public/assets/quarry/minecart.png) |
| Sunset Site | [Original](site/original.png) | [Prompt](site/prompt.txt) | [Crops](site/sheet.json) | [Yard crane](../../../public/assets/site/yard-crane.png) |
| Sandy Cove | [Original](cove/original.png) | [Prompt](cove/prompt.txt) | [Crops](cove/sheet.json) | [Castle pieces](../../../public/assets/cove/castle-pieces.png) |
| Plains | [Original](plains/original.png) | [Prompt](plains/prompt.txt) | [Crops](plains/sheet.json) | [Butterflies](../../../public/assets/plains/butterflies.png) |
| Frost Ridge | [Original](frost/original.png) | [Prompt](frost/prompt.txt) | [Crops](frost/sheet.json) | [Snowman](../../../public/assets/frost/snowman.png) |
| Treetop Timbers | [Room](timbers/original.png), [Slide](timbers/slide.png) | [Room](timbers/prompt.txt), [Slide](timbers/slide-prompt.txt) | [Crops](timbers/sheet.json) | [Lookout and slide](../../../public/assets/timbers/treehouse/lookout.webp) |

The cart, ore, lever, rail and two different hoppers share one sheet.
The activity reuses the trail backdrop, Henry and the illustrated interface.
Sunset's three patterned blocks, hook, miniature crane and truss reuse the
existing panorama, yard deck and ferry art for the scene and supports.
Cove keeps the original mound, spade, wall and distant headland castle.
The new turret, two different shells and three flags are shared by the
picture palette, the preview and Henry's finished beach castle.
Plains adds two butterfly colours with open, half-open and perched poses.
They sit on the existing daisy art at the two running jumps.
Frost Ridge rolls the small snowball along the existing ice and shows the
snowman in its place on the snow runout. Both use the same sheet.

Run `node assets/source/discoveries/prepare.mjs timbers` to pack the two
full scenes at 426 × 240 each, one above the other, into a WebP at quality
0.94. The second crop names its own source in the recipe. The original
[treehouse sheet](../timbers/treehouse/README.md) supplies the mirror of the
open door, the brass bell and the birds. A miniature of the outdoor slide
marks the new door.
