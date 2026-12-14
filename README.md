# Yashwanth H M · Lunar portfolio

[Visit the portfolio](https://yashwanth-hm.vercel.app/) · [Selected work](https://yashwanth-hm.vercel.app/#work) · [GitHub activity](https://yashwanth-hm.vercel.app/#activity)

![The lunar horizon, Earth and Yashwanth H M](public/earthrise.jpg)

I design and build AI products that take action. This portfolio features Mars, Contextline, Canopy CRM and Sevapali.

## Inside the scene

A meteoroid strikes the Moon as Earth clears the horizon. Six agents form from the debris and assemble the page. The camera pulls back and returns to the crater. After landing, the browser handles scrolling in either direction.

The scene combines WebGL 2, a custom perspective camera, hand-drawn vector lettering, canvas particles and optional Web Audio. Press Escape or use Skip intro to go straight to the portfolio. Replay runs it again. Reduced motion opens the page directly.

## Run locally

Static files are in `public`. Run `python -m http.server 8080 --directory public` for the static version. For the live contribution function, run `vercel dev` from the project root with the Vercel CLI.

The Python function at `api/github-activity.py` reads my public contribution calendar. It verifies the dates, levels and totals before returning them. No API key is required. The calendar checks at page load and every 15 minutes while visible. If GitHub is unavailable the most recent saved calendar remains on screen.

## Imagery

The lunar material uses elevation and reflectance data from [NASA’s Scientific Visualization Studio](https://svs.gsfc.nasa.gov/4720/), Ernie Wright, LRO, LOLA and LROC. Earth and cloud textures draw on [NASA Earth Observatory’s Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/). The scene, lighting, impact, motion and lettering were created for this portfolio. Distances and timing are cinematic. NASA has no affiliation with this work.
