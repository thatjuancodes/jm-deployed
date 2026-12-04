# The FDE Office

An interactive portfolio for Juan Miguel Alvarez, Forward Deployed AI Engineering Lead. The office is a rendered image with accessible HTML hotspots and a conventional navigation directory.

## Run locally

Requires Node.js 22 or later and pnpm.

```sh
pnpm install
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Run `pnpm typecheck` to check TypeScript and `pnpm build` to generate the static site in `out/`. Netlify reads the build command and publish directory from `netlify.toml`.

## Profile and links

Edit the panel copy in `components/office-content.ts`. Copy `.env.example` to `.env.local` to add a full résumé URL, a public email address, or a verified LinkedIn profile. For Netlify, set the same values as build environment variables. With the optional values empty, the site shows an on-site profile summary and links to a LinkedIn people search.

## Office artwork

The original office render lives at `public/images/fde-office.webp` (1448 × 1086). Replace the image, update its native width and height in `components/office-content.ts`, and enter each hotspot’s new pixel coordinates measured from the top left of the replacement image. The component scales positions with the artwork at every viewport size.

Generated with the built-in ImageGen tool from the written brief.

<details>
<summary>Generation prompt</summary>

Create an original photorealistic 3D architectural visualization for the hero of a premium personal portfolio website. Landscape 4:3 composition. A complete miniature isometric office cutaway, seen from an upper front angle, with two rear walls and an open front, on a dark low-profile beveled plinth with realistic walnut plank flooring. Fit the full silhouette within the image with a narrow margin. On the left wall a clearly visible off-white planning board with small muted notes above a low bookshelf and plants. On the right wall an expansive floor-to-ceiling dark steel-framed window with a believable nighttime Madrid city skyline, warm scattered building lights. A large dark graphite desk runs diagonally in the middle with exactly three distinct computer monitors visible, showing subtle abstract technical displays without legible text. Comfortable charcoal ergonomic chair in foreground, one warm brass desk lamp, coffee cup and notebook, two small tasteful robot figurines visible on the near right corner of the desk. A modest tall plant near the window. Realistic wood grain and matte walls, restrained cinematic lighting, shadowy ink-blue corners and warm practical light with natural balance. Tiny detailed scale-model craftsmanship and a crisp clean silhouette, photographed like a premium architecture model. Empty room, no people, no graphics, no type, no watermarks, no excessive neon, no gaming or sci-fi aesthetic. Seamless flat uniform #101827 background outside the room with a subtle contact shadow underneath, edges of the entire canvas must be this dark slate navy for seamless blending into the site. The visual focal point is the fully legible office furniture, keep it bright enough to read on a dark website.

</details>
