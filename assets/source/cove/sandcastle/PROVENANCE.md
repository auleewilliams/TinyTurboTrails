# Sandy Cove sandcastle (#186)

The built-in OpenAI image generator produced [this transparent source sheet](sprites.png)
on 20 December 2026 from the [original prompt](prompt.txt). No reference images
were used. The prompt describes an early idea for a flat castle roof. In the
[approved interaction](../../../../docs/sandy-cove-223.md#build-a-sandcastle-186)
both the pile and castle are scenery that Henry walks through.

From the repository root, rebuild the [runtime sheet](../../../../public/assets/cove/sandcastle.png)
with the following command.

```sh
node assets/source/cove/sandcastle/prepare.mjs
```

The offline packer crops the four sprites, samples the centre of each destination
pixel and thresholds alpha at 128 to keep small outlines crisp. The 112 × 56
sheet holds a 72 × 36 castle, a 64 × 17 pile with a bucket, a 16 × 32 spade
and a 20 × 24 pennant. The prompt and the scoop reuse these sprites. The game
loads only the local, packed PNG.
