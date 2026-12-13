# Jeti Senja: Kampung Nelayan

A short fishing game on a fictional jetty in Sekinchan, Selangor. Open the game in a WebGL 2 browser. The sun starts low over the water at 6:45 PM.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Run `npm test` to check cast distance, missed bites, reeling tension, the time cycle and journal records.

Run `npm run build` to type-check the project and produce the static site in `dist/`. Run `npm run preview` to test that build. Vercel can use the Vite preset, the same build command and the `dist` output directory. No API keys or backend are needed.

## On the jetty

- Hold the yellow button, press on the water, or hold Space. Release to cast. Pressing farther to either side of the water changes the direction.
- The float will twitch before it goes under. When you see **Strike!**, press to set the hook and keep holding to reel. Release briefly if tension runs high.
- Open **Catch Journal** to revisit discoveries and personal bests. The browser stores your journal, volume and preferences locally.
- Use the clock to change the light. Turn on **Cycle time of day** in Settings for a seven-minute loop through Senja, Maghrib, Malam and Subuh.
- Sound starts with the first gesture. The sound button toggles the entire mix.
- Press **C** to switch cameras, **J** to open the journal and **H** to hide or show controls. **Escape** closes a panel, cancels a charge or retrieves a line.

## Artwork and sound

The village, sampans, jetty, rod and eagles are procedural Three.js geometry. The water shader distorts a reflected camera view with a seamless wave field and adds tide rings, sunlight and nocturnal plankton. Web Audio synthesizes the ambience and fishing effects. The journal illustrations are original inline SVG.

The checked-in sky, wave and timber textures are ready for use. To regenerate them from the project root, run `python tools/sky.py` and `python tools/surface.py` with NumPy, OpenCV and Pillow installed. Python is only used for optional artwork generation.

Nunito and Kaushan Script are bundled locally through Fontsource. Interface icons include Lucide and custom SVG.
