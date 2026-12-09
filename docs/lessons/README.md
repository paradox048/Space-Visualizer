# Lessons: everything after step 4

Steps 1 to 4 built the core: the API, the fly-through, black holes and the
hologram. After that, the app grew a lot: NASA pictures, planets,
constellations, phones, a demo site, telescope images of the whole sky. These
lessons walk through how each of those was built, in an order that makes
sense to learn them, with code challenges for each.

Every lesson has the same parts:

1. **The problem**: what was wrong or missing.
2. **The idea**: the one concept that solves it, explained without code.
3. **Build it**: the real code, a piece at a time, with the file and the PR it came from.
4. **Challenges**: small functions you write yourself, with tests that tell you when they're right.
5. **Check yourself**: questions to answer out loud before you move on.

| # | Lesson | PRs | Challenges |
|---|--------|-----|------------|
| 1 | [Tests, CI and the bugs they catch](01-tests-and-bugs.md) | 4, 5, 7, 13, 15 | `npm run challenge lesson1` |
| 2 | [Calling web APIs without breaking](02-web-apis.md) | 6, 9 | `python -m pytest challenges/lesson2` |
| 3 | [Exoplanets: querying and joining catalogs](03-exoplanets.md) | 10, 18 | both: `lesson3` |
| 4 | [Constellation lines and the dot product](04-constellations.md) | 22 | `python -m pytest challenges/lesson4` |
| 5 | [3D nebula clouds and lensing in the hologram](05-nebula-clouds.md) | 17, 8 | `npm run challenge lesson5` |
| 6 | [Your own picture in 3D](06-own-picture.md) | 19 | `python -m pytest challenges/lesson6` |
| 7 | [Phones, links and the tour](07-phones-links-tour.md) | 11, 14 | `npm run challenge lesson7` |
| 8 | [Shipping it: one command, a demo site, a README](08-shipping.md) | 21, 23, 24 | `npm run challenge lesson8` |
| 9 | [The real sky: FITS, WCS and stretching](09-real-sky.md) | 26 | `sky` (both) |

## How to run the challenges (Windows PowerShell)

TypeScript, from the `frontend` folder:

```powershell
cd frontend
npm run challenge lesson1
```

Python, from the `backend` folder with your virtual environment active:

```powershell
cd backend
.venv\Scripts\Activate.ps1
python -m pytest challenges/lesson2
```

The tests fail until you fill in `challenges.py` or `challenges.ts`. Answers
are in `challenges/solutions/`, but give each one 15 minutes first. Many
tests end with "matches the real code": once that passes, your function does
exactly what the app does.

## A good way to use these

Read the lesson with the real file open beside it. Before you look at the
"Build it" code, try to say how you'd do it. Then do the challenges without
looking back at the lesson, and only look when you're stuck.
