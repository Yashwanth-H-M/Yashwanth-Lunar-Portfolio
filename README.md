# Yashwanth H M · Lunar portfolio

[Visit the portfolio](https://yashwanth-hm.vercel.app/) · [Selected work](https://yashwanth-hm.vercel.app/#work) · [GitHub activity](https://yashwanth-hm.vercel.app/#activity)

![The lunar horizon, Earth and Yashwanth H M](public/earthrise.jpg)

I build AI agents that turn open tabs into answers you can verify. [See Mars in action](https://yashwanth-hm.vercel.app/#work). [View my résumé](https://yashwanth-hm.vercel.app/Yashwanth-HM-Resume.pdf) · [GitHub](https://github.com/Yashwanth-H-M)

Open to internships and collaborations. Ready to relocate worldwide.

## Project previews

Hover, tap or focus any title to select a project. The arrow keys move between titles.

- [Mars](https://github.com/Yashwanth-H-M/Mars-Fully-Agentic-Browser) compares rotation times from two NASA pages. [Watch the 20-second browser recording](https://yashwanth-hm.vercel.app/mars-comparison.mp4). The silent preview starts when it comes into view and pauses when it leaves. With reduced motion or data saving enabled, select Watch Mars to play. The clip preserves the actions and answer with idle waits shortened. A separate still shows a sample prompt.
- [Contextline](https://github.com/Yashwanth-H-M/Contextline-Multilingual-Voice-RAG) includes a small keyword search over [three test passages](https://github.com/Yashwanth-H-M/Contextline-Multilingual-Voice-RAG/blob/main/tests/fixtures/mini_msmarco_xi.jsonl). Voice input requires browser support and permission. The browser’s speech service may process audio remotely. The portfolio receives no audio. The published retrieval benchmark measures the separate full project.
- [Canopy CRM](https://github.com/Yashwanth-H-M/Canopy-CRM) shows the dashboard rendered with Green Valley Nursery demo records. I worked on the frontend in a team of four, contributing to the dashboard and client-side request deduplication.
- [Sevapali](https://github.com/Yashwanth-H-M/sevapali) walks through the actual booking interface with local example data. The token is illustrative. No appointment is sent.

## Inside the scene

On a first visit, the 4.7-second opening follows a meteoroid impact as Earth clears the horizon. Six agents form from the debris and assemble the name. Returning visitors and readers who start interacting during loading go straight to the portfolio. Replay intro repeats the short opening. Full tour follows the agents through every section, pulls back to both planets and returns to the crater. The tour follows the scrolling camera path. At Contact, drag or tap either planet or use the keyboard controls to rotate it.

The scene combines WebGL 2, a custom perspective camera, hand-drawn vector lettering, canvas particles and optional Web Audio. Press Escape or use Skip intro to go straight to the portfolio. Replay runs it again. Reduced motion opens the page directly.

## Run locally

Static files are in `public`. Run `python -m http.server 8080 --directory public` for the static version. For the live contribution function, run `vercel dev` from the project root with the Vercel CLI.

The Python function at `api/github-activity.py` reads my public contribution calendar. It verifies the dates, levels and totals before returning them. No API key is required. The calendar checks at page load and every 15 minutes while visible. If GitHub is unavailable the most recent saved calendar remains on screen.

## Imagery

The lunar material uses elevation and reflectance data from [NASA’s Scientific Visualization Studio](https://svs.gsfc.nasa.gov/4720/), Ernie Wright, LRO, LOLA and LROC. Earth and cloud textures draw on [NASA Earth Observatory’s Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/). The scene, lighting, impact, motion and lettering were created for this portfolio. Distances and timing are cinematic. NASA has no affiliation with this work.
