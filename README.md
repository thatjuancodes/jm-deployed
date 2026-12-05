# The FDE Office

A full-screen interactive 3D office for Juan Miguel Alvarez, Forward Deployed AI Engineering Lead.

## Run locally

Requires Node.js 22 or later and pnpm.

```sh
pnpm install
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Run `pnpm typecheck` to check TypeScript and `pnpm build` to generate the static site in `out/`. Netlify reads the build command and publish directory from `netlify.toml`.

## Procedural 3D office

The landing page opens directly into a wide view of the full-screen office, with a margin around the cutaway. The first HTML response displays a still of the same room while WebGL and the models load. Drag or swipe to tilt the camera up to 5° in each direction, scroll or pinch over a detail to zoom toward it, and double-click to reset. With the viewer focused, use the arrow keys to tilt, plus and minus to zoom, and Home to reset. The still also serves as the WebGL fallback.

The floor area is twice that of the previous layout. Warm afternoon sun enters through the full-width rear windows, casting long frame shadows across the wood floor. JM's workstation occupies the glazed office in the back-right corner. The eight-seat meeting table faces the whiteboard by the left window across a clear aisle. JM alternates between typing, using the mouse, and glancing between the monitors. Two people use laptops near the board end of the table, each with a separate typing and reading loop. The three characters take turns speaking, with quiet gaps between lines. Each bubble follows its speaker as the camera moves. The room, floor, monitors, keyboard, mouse, and windows are generated in React Three Fiber. The imported furniture, figures, and laptops load from GLB files in `public/models/`. Their creators are credited on the site's Model credits page.

The front-left pantry spans half the office width and extends toward the meeting area. Tiled partitions enclose the refrigerator, two counters, open shelves, coffee machine, and water cooler. The refrigerator sits flush with the main countertop and faces into the pantry. The left-side windows cast afternoon light across the pantry floor. See the [pantry close-up](docs/visuals/office-3d-pantry.webp).

One pair is already on a coffee break when the office opens. They sip, chat, and share occasional attributed excerpts from colleagues’ recommendations. The next pair enters through the front-right doorway and joins them briefly before the earlier pair heads out. Select **Water cooler testimonials** to zoom in and read the next excerpt from the current pair. Reduced-motion mode keeps the pantry occupied with still poses. See the [water cooler conversation](docs/visuals/office-3d-testimonials.webp).

The three curved monitors loop through a demo workflow. A signal moves along each active route as Research, Build, and Review take turns. The roster and handoff log update together, and each cycle ends at the human approval step. Reduced-motion mode keeps the dashboard and characters still. Their animations pause in background tabs. See the [monitor close-up](docs/visuals/office-3d-agent-monitors.webp), [seated workstation view](docs/visuals/office-3d-seated-worker.webp), [meeting-table close-up](docs/visuals/office-3d-meeting-work.webp), [partitioned office](docs/visuals/office-3d-partitioned-office.webp), and [default camera view](docs/visuals/office-3d-meeting-table.webp).

Hover over a pulsing marker to read its label. **Orchestrate agentic swarms** zooms in on the workstation monitors. Selecting it again returns to the overview. **Collaborate and present** starts JM’s six-part whiteboard talk. He leaves his desk through the office doorway, presents at the window-side whiteboard with speech bubbles and live board notes, and returns to his seat when the talk ends. While he presents, the attendees pause their laptop work, turn to face him, and occasionally nod. The talk advances automatically and has pause and topic controls. Reduced-motion mode moves JM directly to the whiteboard. See the [whiteboard talk from the default camera](docs/visuals/office-3d-whiteboard-talk.webp).

The earlier captures show the [initial scene](docs/visuals/office-3d-initial.webp), the [lighting and framing pass](docs/visuals/office-3d-lighting-and-framing.webp), the [Phase 1 preview](docs/visuals/office-3d-phase-1.webp), the [first interactive viewer](docs/visuals/office-3d-default.webp), the [corner workstation](docs/visuals/office-3d-left-corner.webp), and the [full-screen office and whiteboard](docs/visuals/office-3d-fullscreen-whiteboard.webp).

## Earlier portfolio layout

The earlier portfolio components and profile copy remain in `components/` for reference.

## Office artwork

The earlier illustrated office guide used `public/images/fde-office.webp` (1448 × 1086). The current landing still is `public/images/fde-office-meeting-table-poster.webp`, captured from the live 3D scene.

Generated with the built-in ImageGen tool from the written brief.

<details>
<summary>Generation prompt</summary>

Create an original photorealistic 3D architectural visualization for the hero of a premium personal portfolio website. Landscape 4:3 composition. A complete miniature isometric office cutaway, seen from an upper front angle, with two rear walls and an open front, on a dark low-profile beveled plinth with realistic walnut plank flooring. Fit the full silhouette within the image with a narrow margin. On the left wall a clearly visible off-white planning board with small muted notes above a low bookshelf and plants. On the right wall an expansive floor-to-ceiling dark steel-framed window with a believable nighttime Madrid city skyline, warm scattered building lights. A large dark graphite desk runs diagonally in the middle with exactly three distinct computer monitors visible, showing subtle abstract technical displays without legible text. Comfortable charcoal ergonomic chair in foreground, one warm brass desk lamp, coffee cup and notebook, two small tasteful robot figurines visible on the near right corner of the desk. A modest tall plant near the window. Realistic wood grain and matte walls, restrained cinematic lighting, shadowy ink-blue corners and warm practical light with natural balance. Tiny detailed scale-model craftsmanship and a crisp clean silhouette, photographed like a premium architecture model. Empty room, no people, no graphics, no type, no watermarks, no excessive neon, no gaming or sci-fi aesthetic. Seamless flat uniform #101827 background outside the room with a subtle contact shadow underneath, edges of the entire canvas must be this dark slate navy for seamless blending into the site. The visual focal point is the fully legible office furniture, keep it bright enough to read on a dark website.

</details>
