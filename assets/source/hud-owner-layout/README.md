This namespace records only the owner-authorized shared HUD presentation change,
separately from all Cove B source-art/crop/repair records. No image bytes change.
The two baseline files are exact pre-phase15 current sources at HEADbe0e8ec plus
its already approved water-landing presentation. presentation.json stores only
exact unique literal deltas for src/game/hud.ts and src/game/adventure-scene.ts.

The original review compared both files against those deltas. The records
remain here for provenance. The HUD and scene have since changed, and the
current tests exercise their behavior directly.

The scene delta is solely its HUD import and the two letter-flight destination
expressions. The HUD delta removes only the intro legend/scheduler and relocates
the shared bag children/notice through explicit anchors. Existing world/physics,
input, collection timing, art and source pixels remain outside this exception.
