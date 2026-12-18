# MotionPlay

Play movement games, practise in the Academy and customise your avatar.

## Run locally

Use Node.js 24 or newer and npm. From this folder run

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No API key is required. Camera mode needs permission and localhost or HTTPS. The first MoveNet model download needs internet access.

## Verify and deploy

Run `npm test` for regression tests, `npm run lint` for TypeScript and `npm run build` for the production website. Deploy the generated `dist` directory at the site root. Use `npm run preview` for a local production preview.

## Hosting on one.com

Upload the contents of the built site to the HTTPS domain root, with index.html at the top level. Back up any existing site first. Remove the old waitlist.php if you previously deployed the PHP version. Keep source files in GitHub. Run npm ci and npm run check with Node 24 to rebuild dist.

The desktop and mobile forms send submissions directly to Web3Forms. The public form key in src/lib/waitlist.ts determines the destination. Verify delivery by submitting once with an address you control and checking motionplaygame@gmail.com, including spam. Contact uses a separate mailto link. No PHP, server environment variables or extra mailbox are required. There is no separate subscriber database.

[LinkedIn](https://www.linkedin.com/company/motion-play-game) · [X](https://x.com/MotionPlayGame)

## Camera checks

Try the homepage and Avatar Lab with camera access enabled and denied. In Academy, try eight visible arm circles, switching direction after four. Check that straight raises do not count. Pause halfway through a circle and resume. Use +1 rep in guide mode for small shoulder rolls. Automated tests use synthetic coordinates and cannot measure webcam accuracy.

## Motion Tracking 2.0

Enable the webcam and face the preview for about half a second. Game controls adjust to your position and estimated reach. Keep shoulders visible. Catch and Reach need one wrist, Flow needs both, and Dodge uses your upper body. Restart the camera to recalibrate if your position changes substantially. Calibration stays in memory for the session.

After setup, Catch and Reach can use a single visible wrist. A brief dropout keeps the scene visible and protects timers, holds, combos and scores. A longer loss pauses play until the first usable frame. Keep the requested joints visible until the pause message clears. If the camera disconnects, enable it again. The Academy pauses the countdown and practice clock during tracking loss. Turning off the camera explicitly returns to guide mode.

For camera squats, turn sideways so one hip, knee and ankle stay visible. Start upright and return upright between repetitions. Use guide mode and +1 rep for smaller movements. Timed holds check visibility only. Camera estimates cannot assess exercise safety or form.

### Device checks

- Check Catch and Reach at two distances. Lean in Dodge and verify the target follows without recentring.
- Hide a wrist midway through a Flow hold, then show both wrists. Check the partial hold resumes.
- In a timed Academy session, step out of view and check the timer freezes. Turn off the camera and verify guide mode.
- Try Avatar Lab and check that the avatar returns to rest when you leave the frame.
- On a slower device, check feedback and responsiveness. The tracker adjusts sampling to inference time and discards results older than half a second.

## Immersive Studio

**Play** — Enable the webcam to enter the arena. Catch, Dodge, Reach and Flow each use a distinct SVG background. Tap the pause button or press **P** to pause and resume. Open **How to play** with the question mark to practise gestures or choose a game by gesture. Switching games starts a new score.

**Academy** — Enabling the camera opens the large studio automatically. Choose **Large view** to use it without a camera. **Large text** also increases the thickness of your live pose. **Video mirror** adds the camera picture behind the pose. Use **Voice cues** for spoken guidance. The pose guide is a reference illustration. Timed holds do not verify form.

Choose **Learn gestures** before practice to try each action. The lesson cannot start a session. Choose **Use gestures** to enable the menu or **Buttons only** to opt out. Gesture settings are temporary. Exit large view or press Escape to return to the normal controls while keeping the camera active. **Camera off** stops the stream. Use Pause to stop an active exercise before leaving.

### Hands-free menus

Face the camera with both shoulders and wrists in view. Lower both hands below shoulder height for a moment before each action. Hold a gesture for just over one second until the ring fills.

- Raise only your left hand above shoulder level to go back.
- Raise only your right hand to go forward.
- Raise both hands to confirm the game or start, resume or repeat an exercise.

In Academy the menu cycles through the current pathway. During countdowns, gameplay and exercise, navigation gestures are locked, even if tracking temporarily pauses. In Academy, use the Pause button to return to the menu. Touch, keyboard and pointer controls remain available.

### Checks on your device

Try your usual viewing distance, then increase text size and compare the pose view with Video mirror. Check that deliberate holds move only one selection, fast reaches never switch modes and a tracking interruption cancels a menu hold. Check portrait and landscape layouts, spoken cues, reduced motion and camera-off behaviour.

## Camera responsiveness update

Short, local confidence dips have a 105 ms tolerance. Missing required game joints still pause gameplay. The avatar can keep following the body when one extremity drops out after calibration. Camera rendering limits pixel density in the game and Avatar Lab, and live Avatar Lab shadows are disabled. The camera requests up to 30 frames per second.

For optional timing diagnostics, run npm run dev and open http://localhost:3000/?trackingStats=1 before starting the camera. In the browser developer console, look for MotionPlay camera timing summaries. Estimates per second and inference times describe MoveNet processing, while readyPercent describes how often pose checks passed. Initial model warmup, calibration and deliberately pausing can affect results. These summaries stay in the local console and contain no video or joint coordinates. Remove the query parameter and reload to switch them off.

## Musical gameplay

Turn on Sound and choose Basic, a melody or Automatic. Each game and song pairing selects its own instrument. Catch, Reach and Flow advance on success. In Dodge, gear follows the melody. A collision costs one point and plays a softer wrong note on the scheduled beat. Gentle pace slows the rhythm.

| Automatic selection | January–November | December |
|---|---|---|
| Catch | Twinkle, Twinkle, Little Star | Jingle Bells |
| Dodge | Ode to Joy | Deck the Halls |
| Reach | Für Elise | We Wish You a Merry Christmas |
| Flow | The Blue Danube | Jingle Bells |

The browser synthesises the sounds locally. The melody preference is saved on this device. Game sound starts muted each time you enter Play. Spoken guidance and interface sounds keep their own controls.

Choosing Jingle Bells, Deck the Halls or We Wish You a Merry Christmas adds decorations to all four games. Automatic keeps the regular visuals. Reduced motion keeps the snowfall still.

### Melody picker

Use the waveform button beside Sound on the main Play page. Press the play icon beside a song to hear eight notes without changing the selection, score or mute setting. Preview audio plays on request even when the game is muted. Select the title to save a tune. Escape, the close button or clicking outside dismisses the panel and stops the preview.

## Mobile web app

Deploy this project with Vite to the root of an HTTPS site. The build command is `npm run build` and the publish directory is `dist`. For local checks use `npm run preview` after building. A phone visiting a laptop over plain HTTP may lack camera access and installation support.

On a phone, choose **Add to Home Screen** on the free launcher. Where supported the browser asks you to install. On iPhone open the site in Safari, use Share, choose Add to Home Screen, enable Open as Web App if offered and tap Add. On Android use Chrome's menu and Add to Home screen if no prompt appears. The app icon opens MotionPlay at the site root. The phone owner confirms installation. No store account or Academy access is required.

- Choose a game card. Drag on the playfield for touch controls in Catch, Dodge and Reach. Flow needs the camera. The top bar includes Pause and Back. Fullscreen appears where the browser supports it.
- Profile shows saved best scores and a lightweight avatar preview. Opening Avatar Lab loads the full renderer. Auto selects the compact layout on phones. Lite forces that layout. Full restores the full website. Choose Lite view in the website navigation to return.
- Desktop targets 640 × 480 at 30 fps. Lite requests 480 × 360 at 24 fps, caps the main canvas at 850,000 pixels, cuts particles and defers optional engines. The actual camera format and frame rate depend on the device.
- The service worker caches the app shell after a successful online load. First-time use of the camera model or 3D features needs a network connection. Progress is stored locally and might not transfer between browsers or separately installed apps.

Before release, check installation, home-screen launch, rotation, audio, camera permission, touch controls, multitasking and offline relaunch on an iPhone and Android device.

## My Progress and Academy

Open My Progress from the desktop controls or phone launcher to see levels, daily and weekly goals, personal bests and badges. Gentle pace is available there too. Progress is stored on this device.

An action earns 5 XP, a Flow pose earns 10 XP and a golden catch adds 5 XP. Every 100 XP earns a level. The tenth success of the day adds 20 XP and the 75th of the week adds 75 XP. Weeks start on Monday in local time. Progress starts on this build and is saved on this device. Historical personal bests stay separate.

Catch gold for 5 bonus points. Dodge includes sweeping waves after 5 points. Reach gives one extra point for a centre hit and one for hitting within 0.85 seconds. Every third consecutive Flow pose earns 5 extra points. Use the **60s** button to start a new timed round. This resets the round score. Only active play consumes time. When time runs out, press play or P to resume continuous play.

Academy is the planned paid tier, including exercise programmes, learning, training history, Avatar Lab and wardrobe items. The current build offers an explicit in-memory preview for testing, including from direct Academy and Avatar links. End it from Academy, or reload the page. Local preview activity can save practice history and wardrobe progress.

This is a product preview. Anyone can enable preview access. No subscription, pricing, checkout or secure entitlement system is implemented. Before a paid launch, replace preview access with authenticated server-side membership checks and enforce access on premium content delivery.

## Game code

The React screen in `src/components/play/PlayHeroCanvas.tsx` manages controls and the camera lifecycle. Its `game/` directory contains the simulation modules.

- `state.ts` creates one simulation per mounted screen.
- `loop.ts` owns frame scheduling, timing, score updates and resize cleanup.
- `trackingInput.ts` projects camera points and checks collisions.
- `fallingItems.ts` shares spawning and movement between Catch and Dodge.
- `flow.ts` and `reach.ts` handle poses and target rings.
- `drawing.ts` renders the player and game icons.

Run `node --test tests/gameLoop.test.mjs` to step through simulated rounds without a browser. These tests use a mock canvas and do not measure rendering speed.
