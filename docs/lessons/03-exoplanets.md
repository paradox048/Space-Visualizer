# Lesson 3: Exoplanets, querying and joining catalogs

PRs: 10 (planets for the star you visit), 18 (rings around stars with planets).

## The problem

NASA's Exoplanet Archive knows about 6,000 planets. Our star catalog (HYG)
knows about 120,000 stars. We want: click a star, see its planets. That needs
two things:

1. **Get the planet table.** It's a database on someone else's server.
2. **Join it to our stars.** The two catalogs were made by different people
   and don't use the same names. The archive calls a star "eps Eri"; HYG
   calls it "Ran".

## The idea: ADQL, SQL over the web

The archive speaks **ADQL**, a version of SQL for astronomy. You send a query
in a URL and get a CSV back. Paste this in your browser:

```
https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select+pl_name,hostname+from+pscomppars&format=csv
```

`pscomppars` is the "Planetary Systems Composite Parameters" table: one row
per planet, with the best known values filled in. The app asks for:

```python
QUERY = (
    "select pl_name, hostname, hip_name, hd_name, pl_orbper, pl_rade, pl_bmasse, "
    "disc_year, discoverymethod from pscomppars"
)
```

`pl_orbper` is the orbital period in days, `pl_rade` the radius in Earth
radii, `pl_bmasse` the mass in Earth masses. `hip_name` and `hd_name` are
the star's numbers in two big star catalogs. Those are our way in.

Like the star catalog, the whole table is small enough to download once into
`backend/data/exoplanets.csv`. `download_planets` downloads it again when the
file is 7 days old, and if that fails, keeps the old copy. (Lesson 2's rules
again.)

## The idea: join on catalog numbers

Names don't match, but **catalog numbers** do. Both catalogs know eps Eri as
HIP 16537 and HD 22049. So we match:

1. by Hipparcos number (HIP), then
2. by Henry Draper number (HD) for the planets that have no HIP, then
3. by Gliese number for nearby dim stars, where the archive writes "GJ 876"
   and HYG writes "Gl 876".

## Build it: the join (PR 10)

`backend/app/planets.py`. First, pull the number out of "HIP 16537":

```python
def _catalog_number(names: pd.Series, prefix: str) -> pd.Series:
    """'HIP 16537' -> 16537.0, anything else -> NaN."""
    found = names.fillna("").str.extract(rf"^{prefix}\s*(\d+)$", expand=False)
    return pd.to_numeric(found, errors="coerce")
```

`str.extract` runs a regex on every row at once. `^` and `$` make sure
"HIP 123 b" doesn't count. `errors="coerce"` turns anything that isn't a
number into NaN.

Then the three-step match, using pandas Series as lookup tables:

```python
by_hip = stars.dropna(subset=["hip"]).drop_duplicates("hip").set_index("hip")["id"]
by_hd = stars.dropna(subset=["hd"]).drop_duplicates("hd").set_index("hd")["id"]
gl = stars["gl"].str.replace(r"^(Gl|GJ)\s*", "GJ ", regex=True)
by_gl = stars.assign(gl=gl)[stars["gl"] != ""].drop_duplicates("gl").set_index("gl")["id"]

star_id = _catalog_number(planets["hip_name"], "HIP").map(by_hip)
star_id = star_id.fillna(_catalog_number(planets["hd_name"], "HD").map(by_hd))
star_id = star_id.fillna(planets["hostname"].map(by_gl))
```

`.map(series)` looks each value up in the series' index. `.fillna(...)` only
fills the rows the previous step missed, so the order is the priority.
Planets whose star we don't have (too far, or too faint) are dropped.

The API sends the planets as **parallel arrays**, the same shape as
`/api/stars`, because it's smaller than a list of objects and quick to read.

## Build it: the frontend (PRs 10 and 18)

`frontend/src/planets.ts` files them in a `Map` keyed by star id:

```ts
export function planetsByStar(cols: PlanetColumns): Map<number, Planet[]> {
  const map = new Map<number, Planet[]>();
  for (let i = 0; i < cols.count; i++) {
    const list = map.get(cols.star_id[i]) ?? [];
    list.push({ name: cols.name[i], periodDays: cols.period_days[i], /* ... */ });
    map.set(cols.star_id[i], list);
  }
  return map;
}
```

Why a Map? The info box is redrawn every frame. Searching 6,000 planets 60
times a second is wasteful; `map.get(id)` is instant.

`formatPeriod` turns days into something you can picture: "11.2 hours",
"4.2 days", "2,690 days", "12 years".

The rings (PR 18, `planetMarkers.ts`) are a second `THREE.Points` drawn on
top of the stars, using a ring texture drawn on a canvas, with
`sizeAttenuation: false` so they're the same size on screen however far away
the star is. Which rows get a ring?

```ts
export function rowsWithPlanets(ids: number[], hasPlanets: (id: number) => boolean): number[] {
  const rows: number[] = [];
  ids.forEach((id, row) => { if (hasPlanets(id)) rows.push(row); });
  return rows;
}
```

Rows, not ids, because the ring goes at the star's position in the *current*
table. When a new bubble loads, the rings are rebuilt. (Lesson 1: rows change,
ids don't.)

## Challenges

Python, from `backend`:

```powershell
python -m pytest challenges/lesson3
```

1. **`catalog_number(name, prefix)`**: the one-string version of `_catalog_number`.
   - Hint: `re.fullmatch(rf"{prefix}\s*(\d+)", ...)`. Handle `None`.
2. **`gliese_key(name)`**: "Gl 876", "GJ 876" and "GJ876" all become "GJ 876".
3. **`match_planet(planet, by_hip, by_hd, by_gl)`**: the three-step match,
   with plain dicts instead of pandas.
4. **`ADQL`**: write a query for name, host star and period of every planet
   within 10 parsecs (`sy_dist < 10`). Run it in your browser first: put
   `+` for spaces and `%3C` for `<`, and add `&format=csv`.

TypeScript, from `frontend`:

```powershell
npm run challenge lesson3
```

1. **`formatPeriod(days)`**. Hint: `(2690).toLocaleString("en-US")` gives `"2,690"`.
2. **`planetsByStar(starIds, names)`**: the Map, with two plain arrays.
3. **`rowsWithPlanets(ids, hasPlanets)`**.

## Check yourself

- Why join on HIP before HD, and not the other way round?
- What happens to a planet around a star 5,000 light years away?
- Why does `/api/planets` send parallel arrays instead of a list of objects?
- What would go wrong if the rings were stored by row and *not* rebuilt when a new bubble loads?
