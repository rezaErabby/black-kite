# Black Kite — Ghost Signal

**[Play Black Kite in your browser](https://black-kite.vercel.app/)** · [Flight controls](#flight)

A browser prototype set around Gulshan Lake, Dhaka, Bangladesh. Black Kite and Ghost Signal are working titles. The mission is fictional. The game uses an assisted flight model, with FPV, chase and downward survey cameras.

[![Black Kite flying above Gulshan Lake](assets/cover.jpg)](https://black-kite.vercel.app/)

## Play or publish

Run `npm ci` and `npm run build`, then open `dist/index.html` directly in a current browser with WebGL 2. To deploy, put that one file at the root of any static site. It includes graphics, fonts, map and scripts. No API keys, account or backend are required. The game saves the sound setting and best completion time locally when browser storage is available.

## Flight

- Launch Mission starts in the air. Approach the orange drone within 80 game meters. Face the diamond and hold Space or hold the left mouse button to scan until the ring fills. Cut three signals to finish.
- W A S D fly horizontally relative to the heading. Q descends, E climbs and Shift boosts. Drag the mouse or use the arrow keys to look. F faces the closest active drone. C cycles cameras. Esc pauses. M toggles sound.
- On a touchscreen, use the left stick to fly, swipe the view to look, and use the two arrows for altitude. Tap the crosshair to face a drone. Hold Scan to cut a signal. Landscape orientation gives the most room.
- Free Flight starts without mission targets. Pause for controls, restart or the main menu.

## Edit and rebuild

From this source directory with Node.js 20 or newer, run `npm ci` and then `npm run build`. Publish `dist/index.html`. Vercel uses the included `vercel.json` to install dependencies, build the game and serve only the contents of `dist/`. The build uses esbuild and embeds all assets. Three.js 0.181.2 is vendored here with its license. No API calls are needed to play.

- game.js handles the mission, player motion, input and camera.
- land.js builds 3D scenery, reflections, objects and radar imagery.
- kite.js reads the bundled Sculta model and produces rotor and interface sound effects.
- ui.js, shell.html and ui.css control the menus and flight display.
- assets/kite.pipe is the editable Sculta design. assets/kite.glb is its exported geometry.

## Scope

The playable rectangle covers about 0.83 km². Roads, water and many building outlines use OpenStreetMap geometry. Heights are estimates where missing. Facades, foliage, traffic, rooftop details, distant skyline, atmosphere and drone encounters are interpretations. The title artwork is an illustration. Collision is simplified at the building footprint level. Flight is tuned for an arcade game. There is one mission and an exploration mode. There is no walking, weapons simulation or campaign progression yet.

## Credits

Map data © OpenStreetMap contributors. See https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/ . The adapted local geometry database is supplied under ODbL 1.0 in assets/gulshan.json. Coordinates are local game units. Building entries contain floor count (0 for missing), commercial flag, approximate area and outline. Road entries contain display width and polyline. Water and parks contain polygon rings. The area, display widths and feature selection were adapted for this demo. Retain attribution when republishing.

Cover illustration, facade atlas, panorama and tree were generated for this project. Three.js is MIT licensed. The Anton, Barlow, Barlow Condensed and IBM Plex Mono fonts are supplied with their respective licenses. See assets/*-LICENSE.txt.
