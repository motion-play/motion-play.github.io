# MotionPlay

Mobile-first motion gaming. Your body is the controller.

**Landing page** → Download App or Play in Browser  
**AI page** → how the on-device pose engine works  
**Dev page** → technical overview for builders

## Pages

| File | Purpose |
|------|---------|
| `index.html` | Landing page (mobile-first) |
| `play.html` | Live MoveNet web demo |
| `ai.html` | AI / privacy explanation |
| `dev.html` | Developer docs |
| `styles.css` | Shared design system |
| `main.js` | Nav + small interactions |
| `app.js` | Pose detection + skeleton |

## Deploy to GitHub Pages

1. Push this folder to a GitHub repo
2. Settings → Pages → Deploy from branch → `main` → `/ (root)`
3. Site will be live at `https://<user>.github.io/<repo>/`

## Local testing

Open any page via a local server (camera needs HTTPS or localhost):

```bash
npx serve .
# or
python3 -m http.server 8000
```

## Tech

- Vanilla HTML / CSS / JS
- TensorFlow.js + MoveNet Lightning
- Mobile-first responsive design
- No build step

---

Independent project. Not affiliated with Nex Playground.
