# LUCENT — AI product landing page : exact recreation prompt

Source : screen recording of a laptop (720 × 1280 reel, 30 fps, 7.04 s) showing one landing page scrolled top to bottom. All timings below are given on that video's clock ("t", in seconds) and the page is built so that **scroll position maps linearly to t** (t = 1.0 at the top, t = 7.0 at the bottom, 1 t-unit = 1.05 × viewport height of scroll). Every section is pinned on one fixed stage; nothing scrolls natively except the spacer that drives the timeline.

## Pitch
A violet/electric-blue AI brand page. A black loader with a purple halo and a black four-point star; then a full-bleed rounded blue hero card ("Prompts that / think ahead"). On scroll the hero card tilts in 3D and shrinks into a portrait card that becomes the front face of a rotating four-card prism, floating over a giant grey marquee on a white page. The star on the last card turns black and grows until it swallows the screen, revealing a black section with a dotted particle sphere, "Beyond" (top-left) and "all / limits" (bottom-right). A strip of full-height project images rises from the bottom and slides left (Archeon, Zumara, Novae). Then the camera flies forward through a field of floating images; the chrome-star image comes to the centre and expands into the final card "Build beyond / all limits".

Steps : loader (timer) → hero (1.00–1.17) → morph (1.17–1.67) → prism carousel (1.67–3.10) → star zoom (3.10–3.52) → Beyond + sphere (3.52–4.25) → projects (4.22–5.60) → gallery fly-through (5.32–6.85) → CTA (6.82–7.00). Everything between loader and CTA is scroll-scrubbed (it stops when scrolling stops).

## Technical constraints
- One `index.html`, inline CSS + JS, no library. Smooth scroll = own lerp (`cur += (target - cur) * (1 - (1 - .14)^(dt*60))`), native on touch / reduced motion.
- `#stage` is `position:fixed; inset:0; overflow:hidden; contain:strict`, a `#spacer` gives the scroll height `VH + 6 × 1.05 VH`.
- Design frame 1440 × 900, unit `U = min(vw/1440, vh/900)` (CSS `--u`). Mobile (< 760 px) : `U = min(vw/390 × .52, vh/844 × .9)`.
- Expose `window.__seek(t)` for frame-exact testing.

## Assets (all generated, no third-party image)
| key | size | content | used in |
|---|---|---|---|
| sculpt-blue.webp | 800×1100 | glossy twisted ribbon + pearl on dark water rings, electric blue bg, red accent ribbon | hero image, gallery |
| sculpt-red / teal / mint / ice | 500–600 px | same sculpture, recoloured (red, teal, mint, ice blue) | avatars, gallery |
| arch.webp | 1400×1000 | arch of 2600 pastel spheres rising from a blue sphere-cloud floor, starry deep blue sky | project 1 |
| portal.webp | 1200×900 | glowing white ellipse with 7 blue swirl rings, mirrored on a water line, tiny figure | project 2 |
| dunes.webp | 1200×900 | violet dusk sky with stars, mountain silhouette, rippled dunes | project 3, gallery |
| streak-a / streak-b | 1000×800 | face profile dissolving into horizontal blue light streaks | gallery |
| star.webp | 1600×1000 | chrome four-point star (Three.js ExtrudeGeometry, bevel 0.38/0.22, metalness 1, roughness .2) + dark ring, on the purple gradient | gallery hero item → CTA background |

Renders made once with Three.js r180 (AgX tone mapping, PMREM studio of emissive panels white/violet/pink), exported to WebP q78–82.

## Fonts
Inter Tight variable (100–900), self-hosted `fonts/inter-tight.woff2`, `font-display:swap`. Titles 500 with letter-spacing −.045em, project titles 800 −.065em, body 400–500.

## Tokens
| name | hex | use |
|---|---|---|
| page | #f3f3f5 | white page behind hero / carousel |
| ink-2 | #2c2c31 | marquee |
| blue | #2416e8 → #3a1ef0 | hero / CTA gradient (radial #2a17f0 at 18% 10%, radial #5b2fff at 88% 55%) |
| lavender | rgba(205,195,255,.72) | second line of titles |
| pink glow | rgba(255,150,255,.85) | ellipse at the bottom of hero card |
| lime | #c8ff2e | "Browse our templates" blobs |
| black | #000 / #07070b | loader, Beyond, gallery |
| particles | #ec82ff 50 %, #fff 32 %, #b078ff 18 % | sphere |

Card radius 26U (hero/CTA), 22U (prism cards). Hero/CTA inset 16U from every edge.

## DOM / z-order
loader (100) › nav (60) › CTA (55) › gallery (50) › projects (45) › star outline (41) › beyond (40, masked by star) › hero card (30) › white section (10: marquee < carousel 20 < explore button 25).

## Desktop measures (1440 × 900)
- **Nav** : pill centred, top 22, padding 4, radius 12, white 94 % + 1 px rgba(0,0,0,.08), shadow 0 6 24 rgba(10,10,40,.12). Items 11.5 px #55555f, padding 8/13 : star logo tile 30×30 #ececf0, "Wearable", "Neural", "Programs", "Updates", "Search", black button "Get Started" (600, white). Fades in t 1.05→1.17 (y −14 → 0, cubic out).
- **Hero** (card 1408×868) : title 112 px, left 40, top 40, "Prompts that" / "think ahead" (lavender). Image 384×552, centred + 22 px right, top 150, radius 10, above the title (it cuts "ahead"). Paragraph 14.5 px, left 40, top 570, width 380 : "Turn engagement into conversions, trends into traffic, and views into revenue. All with a team that knows how to make social media work for you." Buttons top 666 : "See Pricing" (ghost, white 10 %, border 28 %), "Start Journey" (white, ink #1a1640), 13.5 px, padding 11/22, radius 6. Trust pill bottom 32 : 5 avatars 24 px overlapping −7 + "Trusted by 4000+ creatives". 1 px line from image right to right 40 at top 720. Right text 11.5 px right 40 bottom 48 : "From crafting scroll-stopping content to engineering algorithms we help / your brand break through the noise and go viral."
- **Prism** : card 372 × 603 (ratio 1.62), centre (720, 463). Cards at rotateY(i·90°) translateZ(0.6·w), container translateZ(−0.6·w), perspective 1100. Faces : 1 Browse our templates (black, two lime blobs, two white bars), 2 Ledgerly Lending / Apply for Loan / "The Ultimate / Engine for / Business Lending", 3 "+ Analyze impact of landing page…" pill / "Use AI-based system / analysis — all through / one intelligent platform.", 4 Neural Core tag + "lucent.ai" + white star 58 px + "Intelligence, / beyond limits".
- **Marquee** : 86 px, 400, −.035em, #2c2c31, vertical centre 50 % + 14, words "Design that sells ◦ Speed without compromise ◦ Work that works ◦ Built to convert ◦" (◦ = 0.2em hollow circle, 2 px #9a9aa4). x = −120 − (t − 1.2)·330 (×U).
- **Explore button** : "Explore the collection", black, 12.5 px 600, padding 11/18, radius 7, top = VH − 64.
- **Beyond** : "Beyond" 150 px at (34, 36); "all / limits" 168 px right 34, top VH − 360, right aligned; paragraph 15.5 px 500, left 40, top VH − 250, width 470 (two paragraphs). Top-left violet glow ellipse 52 % × 30 % at (−6 %, −14 %). White mini star 22 px at screen centre.
- **Projects** : panels 60 %, 56 %, 56 % of VW, gap 14, height VH − 126, radius 4. Meta 11 px 600 at (22, 20) : "noa ferrel · 2023 · Architecture Design · Website", "zumar · 2024 · Web Design & Development", "nova · 2024 · Brand · Motion · Web". Titles 78 px 800 at (18, bottom 18) : Archeon, Zumara, Novae.

## Animations (t = video seconds; eIO = cubic in-out, eO = cubic out)
| t | element | property | from → to | easing |
|---|---|---|---|---|
| load | loader halo | scale .92 ↔ 1.06, 1.6 s alternate | — | sine-ish |
| load | loader star | rotate 0→90°, scale 1→1.12→1, 3.2 s loop | — | cubic in-out |
| fonts + hero image ready, min 1.5 s | loader | opacity 1→0, 500 ms | — | cubic-bezier(.4,0,.2,1) |
| 1.17→1.33→1.50→1.67 | hero card | centre / size / rotX / rotY / rotZ : full → (53 %, 48 %, 62 %×64 %, 16°, −14°, 16°) → (49 %, 52 %, 1.25w×1.05h, 10°, 18°, 27°) → prism card (0,0,0) | piecewise eIO |
| 1.30→1.50 | hero content | opacity 1→0 (content scaled with card) | linear |
| 1.38→1.60 | Browse face on morph card | opacity 0→1 | eIO |
| 1.30→1.60 | marquee | opacity 0→1 | eO |
| 1.67→3.10 | prism | rotateY 0 (hold →1.85) → −90 (2.12, hold →2.20) → −180 (2.47, hold →2.55) → −270 (2.86) | eIO per step |
| 1.55→1.70 / 2.95→3.10 | explore button | in / out | eO / linear |
| 3.10→3.16 | white star of card 4 | opacity 1→0 | linear |
| 3.10→3.52 | Beyond mask (star SVG) | size 58 px → ×160 (size = 58·160^(.6·z³+.4·z)) centred on the card star | — |
| 3.10→3.48 | white star outline (×1.08 of mask) | follows mask, fades 3.34→3.48 | linear |
| 3.20→3.62 | sphere radius | 200 → 290 U | eO |
| 3.58→3.86 (+25 ms/letter) | "Beyond" letters | blur 18U→0, opacity 0→1, x +30U→0 | eO |
| 3.68→3.95 (+20 ms/letter) | "all limits" letters | blur 18U→0, opacity, y +24U→0 | eO |
| 3.75→3.92 | paragraph | opacity 0→1 | eO |
| 3.62→4.10 | sphere dispersion | radial ×(1+.55·s), jitter .45·s | eIO |
| 3.80→4.18 | sphere fade | 1→0 | cubic in |
| 4.02→ | Beyond texts | translateY −(t−4.02)·1.25 VH | linear |
| 4.22→4.50→4.67 | project track top | VH·1.02 → VH·.44 → 108U | eO |
| 4.78→5.60 | project track x | 24U − (t−4.78)·1.8 VW | linear |
| 5.32→6.85 | gallery | 13 images on a 3D path, camera z = (t−5.35)·4.3, screen scale = 1.9 / (z−cam), fade in from depth 4.2, fade out at depth .12–.47 | — |
| 6.55→6.85 | star image | lerp to full CTA card (inset 16U) | eIO |
| 6.84→7.00 | CTA text | opacity 0→1, y 24U→0 | eO |

Particle sphere : canvas 2D, 9000 points (4000 on mobile) on 75 latitude rings, bump 1 + .08·sin(7x+3y)·cos(6z−4y), rotation 0.00025 rad/ms + 1.4·t, tilt .35 rad, perspective 3/(3+Z), alpha .3 + 1.8·(1−|Z|)^2.2, additive blending (`lighter`), point size (s+1.1)·1.35·U.

## Interactions
Scroll only (wheel, trackpad, touch, keyboard). Nav links and buttons : hover background / lift 2 px (300 ms, cubic-bezier(.16,1,.3,1)). Nothing is blocked; the timeline is reversible.

## Mobile (< 760 px)
Nav keeps logo, Wearable, Neural, Get Started. Hero title min(56, 13 vw) at (22, 86), image 60 %×36 % of card at (32 %, 34 %), paragraph at 72 %, buttons 84 %, line and right text hidden. Prism card 400 U wide. Marquee 54 U. Beyond texts min(84, 20 vw); para at 30 % VH. Project panels 86 % VW. CTA title min(54, 12 vw) at (22, 20 % VH). Scroll 0.9 VH per t-unit, native scroll.

## Reduced motion
Loader animations off and loader skipped after load; no lerp on scroll; sphere frozen (no time rotation). Layout and scrubbed transitions stay (they are user-driven).

## Acceptance checklist
1. Loader : black, purple halo ~620 U, black star centre, fades into the blue hero card.
2. Hero card fills the screen minus 16 U, image overlaps the end of "think ahead".
3. On first scroll the card rotates clockwise up to ~27° while shrinking, and lands as the black/lime "Browse our templates" card.
4. Four cards turn like a prism, side cards visible as dark slivers, over a grey marquee moving left.
5. The star of "Intelligence, beyond limits" turns black and grows until the screen is black, with the particle sphere inside.
6. "Beyond" and "all limits" sharpen from a blur, the sphere scatters into a ring and fades.
7. Project images rise to fill the screen and slide left : Archeon, Zumara, Novae.
8. Images fly past the camera on black; the chrome star becomes the final "Build beyond / all limits" card.
9. No console error, 60 fps on a laptop, no overlapping text at 390, 768, 1440 px.
