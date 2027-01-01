# Sacred Roads

**A 3D ride across six Indian landscapes, built with JavaScript, Three.js and WebGL 2.** Choose from 12 vehicles, collect 45 stop stamps and keep a separate best time for each trail and vehicle.

[Play in your browser](https://r4hul-s3thi.github.io/sacred-roads/) · [Play without WebGL](https://r4hul-s3thi.github.io/sacred-roads/lite.html) · [Start in Puri](https://r4hul-s3thi.github.io/sacred-roads/?trail=puri) · [Controls](#ride-controls) · [Run locally](#launch) · [Tests](#optional-checks)

## Choose your ride

| Edition | Best for | Progress |
| --- | --- | --- |
| [3D scenic ride](https://r4hul-s3thi.github.io/sacred-roads/?trail=kedarnath) | Exploring the mountains with a WebGL 2 browser | Journal stamps, garage and coins |
| [3D time trial](https://r4hul-s3thi.github.io/sacred-roads/?trail=varanasi) | Select **Time trial** in the trail picker and race your best time | Records by vehicle and route |
| [Light ride](https://r4hul-s3thi.github.io/sacred-roads/lite.html?trail=puri) | Collecting flowers on a three-lane road without WebGL | Separate best score for each trail |

## Take your first ride

1. Open **Start Ride**, pick a route and leave **Scenic** selected. Try **Puri** for the coast or **Varanasi** for the riverfront.
2. Hold **W** to accelerate, steer with **A** and **D**, or press **Space** for cruise. Touch controls appear on the ride screen.
3. Press **C** to change the camera. Press **P** to frame a photo. Pause with **Esc** and open the ride journal to see the next undiscovered stop.
4. Try a time trial when you know the route. Your first acceleration starts the clock.

## Play without WebGL

If your browser cannot create the 3D scene, choose **Play Light ride** or open [the 2D edition](https://r4hul-s3thi.github.io/sacred-roads/lite.html). It uses Canvas 2D and shares the six trail names, distances and stops with the full game.

Choose a trail and press **Start ride**. The car accelerates automatically. Tap the arrows or use **A / D** or **← / →** to change lanes and collect flowers. Press **Space** to pause or resume. Switching tabs pauses the ride. Each trail keeps its own best flower count on this device. This edition leaves 3D garage ownership, stamps and time trials untouched.

## Take your progress with you

The game stores progress in this browser on this site. **Continue** uses your most recently discovered stop on the selected trail. Returning to a known stop leaves discovery order intact.

**Resume a different route** from the title screen. Open **Ride journal**, expand a trail and choose **Resume at**. Each route remembers its own most recently discovered stop. A new route starts at its first stop. For example, you can switch from Puri to Kedarnath and later resume Puri directly from its journal card.

Choose **Ride journal → Export progress** to save a small JSON file. Open **Import progress** in another browser, review the trail, vehicle count and stamp count, then confirm. Import replaces the local journey and garage. Export a backup first and close other game tabs. Graphics and sound preferences remain specific to each device.

The backup includes trail records, discovery order, garage ownership, chosen paint, coins and distance. The reader validates entries against the game's own map and vehicle catalogue before writing. The game can run without persistent storage, but a browser that blocks storage may lose progress on reload.

## What to explore in the code

| Concern | Implementation |
| --- | --- |
| Consistent movement | [Ride simulation](src/ride.js) separates movement from drawing. Tests exercise 30, 60 and 120 Hz. |
| Large environments | [Ghats](src/ghats.js) streams nearby sections. [Materials](src/materials.js) batches repeated geometry. |
| Fair timing | [Stopwatch](src/trails.js) measures elapsed time independently of physics catch-up. |
| Save portability | [Passport](src/passport.js) validates files and restores the earlier garage if the second storage write fails. |

## Six trails

Choose **Start ride**, pick a trail and a starting point, then select **Start ride** in the trail picker. The last trail is remembered. The 45 named locations and distances are for the game. They are artistic interpretations of each place.

| Trail | One way | Setting |
| --- | ---: | --- |
| Varanasi · Ghats Trail | 2.56 km | First light on the Ganga |
| Puri · Rath Yatra Coast | 2.88 km | Golden beach, festival arches and market |
| Kedarnath · Himalayan Trail | 3.20 km | Morning mist, pines and snow peaks |
| Amritsar · Golden Sarovar | 2.24 km | Lamps and evening reflections |
| Rameswaram · Pamban Trail | 3.52 km | A sea crossing at sunset |
| Tirupati · Seven Hills | 3.36 km | Sunrise above the clouds |

**Scenic** is the default. It has no clock or failure state. From the map (**Tab**) or pause menu (**Esc**), choose **Trails & fast travel** to start a fresh trip. Fast travel retains your vehicle and banked progress. It resets the trip distance and flower locations. A partial leg earns distance and flower coins. The 200-coin arrival bonus requires riding a full leg.

**Time trial** starts at the first stop. Accelerating starts the stopwatch. Opening the map or pausing suspends timing. Cruise and cinema are disabled until the trial ends. Each trail and vehicle combination has a separate personal best saved in the browser. There is no time limit. The return ride is scenic.

## Courtyard Garage

Choose **Garage** on the title screen or press **G**. You can also open it from the ride pause menu. On a new profile the display previews the Sports Bike. **Start ride** uses the equipped vehicle, initially the Classic Roadster.

- Pick one of 12 models with the cards or left and right arrow keys. Use the paint swatches to change the finish. Each model remembers its own colour.
- Drag or use **Q** and **E** to rotate. Scroll, pinch or use the plus and minus buttons to change zoom. The circular arrow toggles automatic rotation.
- **Test ride** or **T** previews any vehicle for free. Use **Esc** and **End test ride · Garage** to return. Trial distance, flowers and coins do not affect your save.
- **Unlock** spends the displayed in-game price. **Ride** equips an owned vehicle and starts a new trip. Opening the garage from pause ends the current trip.
- Start with 350 coins. Earn 1 per 10 metres, 5 per marigold and 200 for completing a full scenic trail leg. Speed limits and handling are tuned for shared scenic trails.
- Ownership, equipped vehicle, paint, coins, lifetime distance, landings and flower count use local browser storage. Settings have their own save. Each browser and origin has a separate profile. Storage for standalone files depends on browser permissions. Open trips do not resume after reload.

## Varanasi Ghats Trail

Choose **Start ride**, then **Varanasi** and **Assi Ghat** to leave the ghat for Dashashwamedh Ghat at sunrise. Hold **W** to pedal or accelerate or press **Space** for a hands-free tour. Use **Tab** to see the ten ghats. On the Classic Roadster each 2.56 km leg takes approximately eight minutes on cruise, a little less with tailwinds. At the landing, use **Ride back**, **Enter** or **Space** to turn around. The odometer keeps the total across both directions.

The ride is an artistic interpretation of the riverfront. The continuous path and in-game distances are fictional. There are 80 collectible marigolds. Missed flowers remain available on the ride back. Starting a fresh ride resets the trip distance and pickups. Lifetime totals remain in the garage.

The original 640 m [Sanctuary Loop](http://127.0.0.1:8841/?trail=lake) remains available with `?trail=lake`. All trails support the garage selection. 

## Launch


To work with the source, run the following command in the folder that contains this README.

```powershell
python -m http.server 8841 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:8841/). Use an HTTP server for the source because the browser loads ES modules from relative paths. The game has no package install, build or network dependency. For static hosting, keep index.html, styles.css, src and vendor together.

## Ride controls

| Action | Keyboard or mouse | On-screen controls |
| --- | --- | --- |
| Accelerate or brake | Hold W or S, or use Up or Down | Hold the double chevron or brake |
| Steer across the trail | Hold A or D, or use Left or Right | Hold a left or right arrow |
| Follow the route automatically | Space | Speedometer button or Cruise |
| Ring the bell or sound the horn | B | Bell or horn button |
| Change camera | C | Camera button |
| Watch a cinema ride | V | Movie camera button |
| Look around and zoom | Drag and scroll | Drag and pinch |
| Open or close the map | Tab | Mini-map or close button |
| Show or hide the HUD | H | Tap the scene, then the exit icon to restore controls |
| Recenter | R | Pause, then Return to trail |
| Photo mode | P | Pause, then Photo mode |
| Pause or resume | Escape | Pause or Resume |
| Fullscreen where available | F | Title screen corner button |

The trail guides the vehicle through bends. You control speed and lateral position. Collect glowing marigolds for 3.5 seconds of tailwind. Some flowers require steering to either side. A missed flower carries no penalty.

**C** cycles through chase, side, portrait and overhead views. Cinema starts cruise, hides the controls and sweeps around the moving vehicle. Leaving cinema with **V** keeps cruise active. Pressing the pedal or brake returns you to manual riding. Use the pause menu for ride sound, settings, the route map, the garage or the title screen.

With a standard gamepad, use the left stick to steer and the right and left triggers to pedal and brake. The bottom, right, left and top face buttons control cruise, bell, camera and cinema respectively. Start opens pause. Keyboard or touch can also operate the menus. Physical gamepad support is unverified.

## Use the panorama

| Action | Mouse or touch | Keyboard |
| --- | --- | --- |
| Open | Select View panorama | Focus View panorama and press Enter |
| Look around | Drag | Arrow keys |
| Zoom | Scroll or pinch | |
| Recenter | Compass button | R |
| Return to title | Back arrow | Escape |
| Toggle fullscreen when supported | Corner icon | F |

Settings take effect with **Apply**. The close button or Escape discards unapplied changes. Reset defaults updates the selections in the dialog. Apply to keep them. The browser remembers preferences locally when storage is available. Each origin can have its own preferences.

Auto chooses a preset from graphics capabilities and hardware hints. It reduces detail after consecutive slow measurement windows, ignoring startup and resizing. Manual presets remain fixed. Turning ambient motion off stops continuous rendering in the panorama. In a ride, pedalling, steering and camera motion continue while ambient animation pauses.

## Graphics and performance

**Ultra** keeps the most distant details and updates shadows every frame. **Medium** caps scenic ride rendering at about 624,000 pixels, with the HUD at browser resolution. Low and Medium reuse some shadow frames and reduce distant crowd detail. **Auto** can step down if performance drops. The title, courtyard, and Sanctuary Loop use their own settings. Use Settings to inspect the local frame rate.

The coastal and mountain riders wear a canvas pack on powered two-wheelers. The vintage scooter carries a strapped bedroll. The graphics pass adds sculpted sports bodywork, updated lights and registration mounts, rough alpine stone and water, beach nets, market garlands, and fallen petals along the ghats.

## Title and navigation

**Start Ride** and **Maps** open the trail picker. **New Journey** appears until the first recorded visit. **Continue** uses your last selected trail, its most recently discovered stop and your equipped vehicle. It does not restore a mid-leg position or restart a timer. The storage keys and save format are unchanged.

Use the arrow keys and Enter to navigate the title controls. **Photo Mode** opens the selected trail for pictures without recording a journey. The optional [coffee link](https://ko-fi.com/r4huls3thi) appears on the title, in Pause and in Credits. It opens in a separate tab and requires internet access. The game and loading artwork run offline.

Each map has an illustrated loading screen. The percentages report completed preparation steps. Scene construction and the first WebGL draw can take longer than the other steps. **Settings** shows the current frame measurement. The optional debug counter stays off the title screen.

## Light, sound and the ride journal

**Photo mode** freezes the ride, including any trial timer. Press **P** or choose **Photo mode** from pause. Drag to orbit, scroll or pinch to zoom, and adjust exposure or lighting. **Grid** adds a composition guide. **Rider** hides the vehicle and rider together. **Hide tools** folds the lower control panel. **Take photo** opens a preview, then **Save PNG** downloads the picture at the current render resolution. The image omits controls, grid and floating pickups on the six scenic trails. Close the preview, then press **P** or **Esc** to restore the original view, lighting and ride state.

**Time of day** is under pause. A full simulated day takes 36 minutes of active play. Each new trail starts in its own light. Switch off **Day cycle** to hold a particular time, or press **Trail light** to return to that trail's starting hour. Ambient motion determines the initial cycle switch on a fresh trip. The separate Sanctuary Loop has fixed lighting.

**Settings → Sound** has master, music, world ambience and vehicle/effects levels. Select **Apply** to keep your mix. The pause menu also has a mute toggle. All sound is generated by Web Audio after interaction. The six trails use original synthesized flute, drum and plucked drone parts, wind, water, bird calls, bells and different ambient layers. No sound files are loaded.

**Ride journal** is on the title and pause menus. Open a card to see stops and vehicle-specific times. Visiting a stop through fast travel counts as discovery. Completing a trail requires a full leg. Garage test rides are excluded. Existing saves keep earlier trail, garage and distance totals. Play in one tab at a time because tabs on the same origin share a save.

## Source guide

- `src/travel-gear.js` builds the animated rider’s pack and the vintage scooter bedroll. `src/coachwork.js` provides seat, tyre, cabin and scooter details. `src/pedestrians.js` handles nearby walkers. `src/loading.js` paints the loading artwork.

- `src/daylight.js` controls the simulated sun, lighting and night lamps. `src/photo.js` manages the camera controls and PNG preview. `src/journal.js` reads progress and best times. `src/soundscape.js` schedules the score and ambient voices.
- `src/main.js` starts WebGL, measures frames and handles visibility and context loss. `src/frame-loop.js` handles timing. The foreground fallback displays updates/s when browser animation callbacks stall.
- `src/trails.js` defines the six journeys, timing and local records. `src/atlas.js` handles trail selection and fast travel.
- `src/terrain.js`, `src/landscapes.js` and `src/landmarks.js` build the terrain, scenery and architecture for the five additional trails.
- `src/river-route.js` defines the route, turnarounds and maps. `src/ghats.js` streams nearby scenery in 40 m sections.
- `src/ghat-city.js`, `src/ghat-architecture.js`, `src/ghat-materials.js` and `src/ghat-life.js` build the riverbank, architecture, surface textures and animated life.
- `src/ui.js` handles the title, input and saved preferences.
- `src/world.js` controls lighting, rendering, quality presets and the limited panorama view. Its scenery and mirror caches are specific to this viewpoint. The ride uses a separate live 3D scene.
- `src/atmosphere.js` shades the procedural sky, layered ridges, scattering and animated water.
- `src/materials.js` generates textures and batches geometry.
- `src/sanctuary.js`, `src/vista.js` and `src/garden.js` build the opening scene and its animated details.
- `src/trail.js` builds the loop, lake, plants, lamps, boats and pickups.
- `src/model.js`, `src/rider.js` and `src/vehicles.js` model and animate the cyclist, scarf and bicycle.
- `src/fleet.js` defines specifications, prices and the local save. `src/machines.js` models the other eleven vehicles. `src/garage.js` and `src/court.js` handle the controls, catalogue and courtyard. The stationary court is rendered again when the display changes. The foreground model and reflection render live.
- `src/ride.js` handles motion and cameras. `src/ride-ui.js` supplies the HUD, map and input. `src/audio.js` synthesizes the bell, chain, chime, horn, motor and engine sounds.
- Three.js r170 is included in `vendor` under the accompanying MIT license. All scenery, textures and effects are generated at runtime. The screenshots are review material only.

## Optional checks

Use Node.js 22.12 or later. Each file is an independent test script. No package installation is required.

```sh
node tests/trails.mjs
node tests/ride.mjs
node tests/fleet.mjs
node tests/varanasi.mjs
node tests/frame-loop.mjs
node tests/daylight.mjs
node tests/resume.mjs
node tests/passport.mjs
node tests/lite.mjs
```

For a save regression check, discover a stop farther along a route, then a new stop behind it. Reload, choose **Continue** and check that the second stop wins. Export the journal, import it in a fresh profile and compare stamps, vehicle and best times.

## Hosting

Serve the repository root with GitHub Pages or any static web server. Keep `src/`, `vendor/`, `index.html`, `lite.html`, `styles.css` and the Three.js license together. A blank canvas usually calls for checking WebGL 2 support, graphics acceleration and whether JavaScript files load with a module-compatible content type. Use **Low** graphics on slower devices.
