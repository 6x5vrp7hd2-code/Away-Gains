# Away Gains

Training, meals and a printable A5 logbook for people who work rotations (11/3, 10/4, 17/4, 3/1, 14/14, 21/7),
and for people at home who train 2 to 6 days a week.
React, TypeScript, Tailwind CSS and Vite, installable as a PWA. There is no server: all data stays in the browser.

## Run it

```bash
npm install
npm run dev      # local development
npm run build    # type-check and build to dist/
npm run preview  # serve the built site
```

## Deploy

| Setting | Vercel | Cloudflare Pages |
| --- | --- | --- |
| Framework preset | Vite | React (Vite) |
| Build command | `npm run build` | `npm run build` |
| Output directory | `dist` | `dist` |

After the first `npm install`, commit `package-lock.json` so every deploy uses the same versions.

## Where things are

| File | What it does |
| --- | --- |
| `src/App.tsx` | First-run questions, then Today, Food, 70 days and Settings |
| `src/components/Welcome.tsx` | Front page shown before the plan is set up |
| `src/components/Figures.tsx` | Calorie figure and macro bar |
| `src/lib/rig.ts` | The 3D mannequin: fixed bone lengths, joints worked out from where hands and feet are |
| `src/lib/moves.ts` | Key poses, captions and steps for every exercise |
| `src/lib/gear.ts`, `src/lib/stage.ts` | Kit models, and the WebGL drawing |
| `src/components/MoveDemo.tsx` | Plays a demo; falls back to a still without WebGL |
| `src/assets/` | Photos, dumbbell renders and a still from every 3D demo (`moves/`) |
| `src/lib/engine.ts` | Calorie formula, 70-day schedule, portion sizes, storage, backup, page imposition |
| `src/data/equipmentMap.ts` | Workouts by equipment, and the mess-hall food list |
| `src/data/kettlebells.ts` | Every kettlebell session: warm-up, moves, reps, rests and rounds |
| `src/data/menus.ts` | Food values, every dish with its recipe, supplements |
| `src/components/Photos.tsx` | Before and after photos, shrunk and kept on the device |
| `src/components/Logo.tsx` | Logo used in the app and booklet |
| `src/components/Art.tsx` | All other SVG artwork |
| `src/components/Booklet.tsx` | The A5 pages in each volume: 48, or 52 when the plan has kettlebell sessions |

## Calorie formula

- Daily energy = resting energy (Mifflin-St Jeor) x 1.25, plus 0.00048 kcal per step per kg, plus 2.5 kcal per kg for each lifting session, averaged over the block, plus about 1 kcal per kg where there are two kettlebell sessions a week.
- Deficit: 400 kcal, capped at 20% (faster fat loss: 580 kcal, capped at 25%). Muscle gain: plus 250 on shift, plus 200 on leave.
- Protein 2.15 g per kg, fat 0.75 g per kg, carbs fill the rest. Body weight counts up to a BMI of 30.
- Never below 1,500 kcal (men) or 1,200 kcal (women).

## Meals

- `DISHES` in `src/data/menus.ts` holds every dish. `menuForDay` picks a different set each day and resizes it to the person's protein, calories and fat.
- Seven different dinners a week. Four lunches a week, each cooked for two days, because chilled leftovers keep for 2 days (cooked rice 24 hours).
- `shoppingList` adds up every ingredient of every meal in the week, flavourings included.
- Food values are typical label values, not lab figures.

## Kettlebell sessions

All in `src/data/kettlebells.ts`. The 20 scheduled sessions follow the owner's kettlebell guide:

- Weeks 1 and 2: Foundation, twice a week.
- Weeks 3 to 5: circuits A and B, C and A, B and C.
- Weeks 6 to 10: flows 1, 2 and 3 in turn.

That guide is marked as AI-generated, so have a qualified trainer check it before selling. Where it gives two swing heights
(shoulder and chest) the app says chest to shoulder height.

Four timed sessions can also be picked in the app:

- Swings and deadlifts: two of the three 10-minute rounds in PubMed 24345977.
- Swings and get-ups: 100 one-arm swings and 10 get-ups on the clock, a standard coaching routine.
- Clean, press and squat: 2, 1 and 3 reps every minute, 20 minutes building to 30, a standard coaching complex.
- Intervals: 15 seconds on, 15 off for 20 minutes, from the American Council on Exercise study. Swings first, then snatches.

## Brand files

`brand/` holds the logo and mark as SVG and PNG. Colours: black `#080808`, amber `#EFA21C`, steel `#CFCBC4`, white.
The lettering is based on Montserrat, an open-licence font, saved as outlines.

## Printing

Each volume is 52 A5 pages on 13 double-sided A4 sheets, or 48 on 12 for plans without kettlebells. Print landscape at 100%, margins none, background graphics on,
double-sided with flip on short edge. Fold the stack and staple the spine.

## Note

General fitness information, not medical advice.

## Photo credits and licence

The dumbbell pictures and exercise guides were made for Away Gains. The other photos are from Pexels, colour-graded to match the brand:

| File | Pexels photo ID |
|---|---|
| `worker.jpg` | 4041941 |
| `hand.jpg` | 37281143 |
| `back.jpg` | 8875090 |
| `chicken.jpg` | 6107756 |
| `prep.jpg` | 5794778 |

The Pexels licence allows free commercial use and editing without credit. Do not sell the photos unaltered, suggest the people in them endorse Away Gains, or use them in a logo or trademark.
