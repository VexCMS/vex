# Vex symbol candidates: control-room direction

All files use viewBox 0 0 16 16 and currentColor. Strokes use square caps, a miter join, and width 2.25 unless noted, the same family as the current mark. `preview.html` / `preview.png` show each candidate at 16, 32, 64 and 160 px on #0A0A0A (ember #F07040) and #F5F5F5 (ember #BD3E00). The current mark appears as row 00 for reference. I checked legibility at 16 px by enlarging 1x renders with nearest-neighbour scaling; the generator and checker are in `/home/claude/brand/gen.py` and `render.sh`.

## 01 Trim (conservative)
The current V with small corrections. The apex is centred on x=8, both arms are pulled in 0.25u for an even optical margin, and the stroke ends sit on half-pixel rows. "Control" comes from the setting (bezels, LEDs, typed code), not the mark.
- **16 px:** Crisp, identical in legibility to the current mark.
- **Similarity risk:** Low. A plain V is generic, so it is hard to protect and has little personality alone.

## 02 Status
The V with a 2x2 square status LED in its notch, pixel-aligned at (7,2). The LED is "the system is live", the same square LED the site uses on every panel.
- **16 px:** Good. The LED is a clean 2x2 pixel block, clearly apart from the arms on dark and light.
- **Similarity risk:** Low to medium. A V with a dot above it can read as a stylised person or a "check-in" pin. It does not resemble NASA, SpaceX, Vercel, Convex or Supabase.

## 03 Trace
The V drawn as one signal trace. It runs flat in on a baseline, dips to the V, and runs flat out, like a telemetry line or a scope trace showing one event. It is one continuous stroke, so it is the closest relative of the current mark.
- **16 px:** Good. The shoulders read as distinct horizontal pixels and the V stays dominant. The trace runs to the edge, so allow for no padding in tight UI.
- **Similarity risk:** Medium-low. It is shaped a little like a bracket or a "tab" glyph. Some logos use V-in-a-line forms (a few audio brands, and Volvo/Vodafone use different devices), but I don't know of a close match. Do a trademark search before adopting it.

## 04 Converge
Two separate traces close in on a 4x4 lock-on square where the V's point would be. It means "inputs converging on the thing you control". The V is implied, not drawn.
- **16 px:** OK. The arms and the pixel-aligned square stay separate, but the gap makes the V weaker. At small sizes it can read as "Y" or "!".
- **Similarity risk:** Medium. At large sizes it can look like a stylised person or a lanyard/medal. It is the weakest at being "the V of Vex".

## 05 Bezel
The V framed by four pixel-aligned corner registration marks (2u stroke), like a panel bezel or camera-lock reticle. "This is the thing in focus / under control".
- **16 px:** Fair. The brackets are crisp (I snapped them to whole pixels after the first render blurred them). I narrowed the V (2u stroke) to keep a 1 px gap from the brackets, so it is a little small. The brackets dominate at 16 px; it is better at 32 px and above.
- **Similarity risk:** Medium. Corner brackets are the generic "scan/focus/screenshot" UI icon, so it could read as a QR or scan button. It is not like any specific major logo.

## 06 Key (filled)
A backlit console key: a solid 14u square with the V (2.25 stroke, same caps) cut out using a mask. **I made it filled on purpose:** it is the only candidate that keeps its full weight at 16 px. The tile reads as a physical switch on the console wall, and it works as an app icon and avatar with no extra container.
- **16 px:** Best of the set. It has strong contrast and a clear V on both backgrounds, and the cut-out V is vertically centred in the tile.
- **Similarity risk:** Medium. "Letter knocked out of a square" is a common favicon pattern (for example Vimeo's old V tile and many SaaS tiles), so it differs from them only by the shape of the V and the colour. It has no triangle, so it is not Vercel-like. The mask id `vex-key-cut` must stay unique if you inline the SVG more than once with different shapes.

## 07 Matrix (filled, bold)
The V spelled in a 5x5 LED dot-matrix readout: 2u pixels with 1u gutters, 9 lit cells, all on whole pixels. It is a status-board character, the V as it would show on an annunciator panel.
- **16 px:** Crisp, every cell is an exact pixel block. It is light in weight, though, and reads as a dotted V rather than a solid mark. It works better from 32 px up.
- **Similarity risk:** Low to medium. Pixel-font letters are common in retro and gaming brands. It is not like any of the listed logos.

## Dropped
- **Heading** (V pointer over a scale bar): at every size it read as the standard "download / save to disk" icon.
- **3x3 lit/unlit grid:** at 16 px the unlit pilot cells merged with the lit ones and the V disappeared. The 5x5 Matrix replaces it.

## Top 2 recommendations
1. **03 Trace.** It is the most natural evolution. It is still one stroke with the same caps, weight and rounded bottom, so the founder's mark is clearly still there. The two baseline shoulders turn it into a telemetry trace that fits the console-wall site (the trace can animate, drawing itself the way the code types itself). It holds up at 16 px.
2. **06 Key.** It is the strongest small-size asset and the clearest "control" metaphor: a lit button on the panel. It uses the same V geometry, cut out instead of stroked, so it pairs with Trace. Use Trace as the primary symbol and in the wordmark lockup, and Key for the favicon, app icon and avatar.

Runner-up: **02 Status.** Its LED links directly to the site's status lights, but it is a step behind the two above in originality.
