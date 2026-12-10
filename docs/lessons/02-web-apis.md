# Lesson 2: Calling web APIs without breaking

PRs: 6 (NASA picture downloads fail safely), 9 (Astronomy Picture of the Day).

## The problem

The app depends on servers it doesn't control: NASA's image library and the
APOD API. Those can be slow, down, rate-limited, or behind a hotel Wi-Fi page
that answers every request with "Please sign in" and status 200. Before PR 6,
one bad answer could get **saved into the cache as if it were a picture**,
and then the app would show a broken image forever, even after the internet
came back.

The rule of this lesson: **a failed download should cost you one missing
picture, never a broken app.**

## The idea: four layers of defence

1. **Catch the failure.** Network errors become `None`, not a crash.
2. **Check what you got.** Status 200 doesn't mean "a picture". Check the
   content type, and the JSON's shape.
3. **Write atomically.** Never leave half a file in the cache.
4. **Cache good answers.** The second time is instant and works offline, and
   you don't use up your API allowance.

## Build it: the image library (PR 6)

`backend/app/images.py`. Searching returns JSON; we pick the first link:

```python
def find_image_url(query: str, client: httpx.Client) -> str | None:
    resp = client.get(SEARCH_URL, params={"q": query, "media_type": "image"}, timeout=20)
    resp.raise_for_status()
    try:
        items = resp.json()["collection"]["items"]
    except (ValueError, KeyError, TypeError):
        # Not JSON, or JSON in a shape we don't expect: treat it as "no picture".
        return None
    for item in items:
        if not isinstance(item, dict):
            continue
        for link in item.get("links", []):
            if isinstance(link, dict) and link.get("render") == "image" and link.get("href"):
                return link["href"]
    return None
```

Every `isinstance` and `.get` is there because someone else's JSON can change
shape. `params=` lets httpx encode `Crab Nebula` as `Crab%20Nebula` for you.

Then `get_image` downloads it, and checks before saving:

```python
    except httpx.HTTPError as err:
        print(f"Could not fetch image for {object_id}: {err}")
        return None
    # A proxy or captive Wi-Fi page can answer 200 with HTML. Don't cache that.
    if not resp.headers.get("content-type", "image/").startswith("image/"):
        return None
    write_atomically(path, resp.content)
```

And `main.py` turns `None` into a 404, so the frontend just shows the nebula
without a photo.

## The idea: atomic writes

Writing a 2 MB file takes time. If the server stops halfway (you press
Ctrl+C), the cache has half a JPEG with the right name, and the code above
will happily serve it next time because `path.exists()` is true.

The trick: write to a **temporary file in the same folder**, then **rename**
it. A rename within one folder happens all at once: other code sees either
the old file or the new one, never half of one.

```python
def write_atomically(path: Path, content: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=path.name + ".", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(content)
        os.replace(tmp, path)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise
```

The first version used `path.with_suffix(".part")` as the temporary name.
PR 15 found the problem: two browser tabs asking for the same picture at once
would both write to `m42.part`. `tempfile.mkstemp` gives every call its own
unique name. `os.replace` (not `os.rename`) is used because on Windows,
`rename` refuses to overwrite an existing file.

## Build it: APOD (PR 9)

`backend/app/apod.py`. The API needs a key; `DEMO_KEY` works without signing
up but allows only a few calls an hour. So:

```python
api_key = api_key or os.environ.get("NASA_API_KEY") or "DEMO_KEY"
```

Keys come from **environment variables**, never from the code, so they never
end up on GitHub. In PowerShell: `$env:NASA_API_KEY = "your key"`.

The tricky part is "today". NASA posts a new picture around midnight US
Eastern time. At 9 PM in Vancouver it's already tomorrow in UTC, but not in
New York, so asking for "today in UTC" gives a 404:

```python
def apod_today() -> date:
    return (datetime.now(timezone.utc) - timedelta(hours=5)).date()
```

And even then, the picture may be a few minutes late. So `get_apod` tries
today, then yesterday, and caches whichever works under the date NASA says it
is:

```python
days = [day] if day else [apod_today(), apod_today() - timedelta(days=1)]
with httpx.Client(follow_redirects=True) as client:
    for d in days:
        cached = cache_dir / f"{d.isoformat()}.json"
        if cached.exists():
            return json.loads(cached.read_text(encoding="utf-8"))
        entry = fetch_apod(d, client, api_key)
        if entry is None:
            continue
        path = cache_dir / f"{entry.get('date', d.isoformat())}.json"
        write_atomically(path, json.dumps(entry).encode("utf-8"))
        return entry
return None
```

## Build it: testing without the internet

You don't want tests that fail when NASA is down. `tests/test_apod.py` and
`tests/test_images.py` use `httpx.MockTransport`: a fake network where you
decide every answer. That's how the tests check the 200-with-HTML case, the
"today isn't up yet" case, and the bad-JSON case, all in milliseconds.

## Challenges

```powershell
cd backend
python -m pytest challenges/lesson2
```

1. **`apod_day(now)`**. Like `apod_today`, but you pass the time in, so it
   can be tested. `now` may be in any time zone.
   - Hint: `now.astimezone(timezone.utc)` converts it first.
2. **`days_to_try(today)`**. The two days to ask for, in order.
3. **`is_jpeg(data)`**. Every JPEG starts with the bytes `FF D8 FF`. Check
   for them. (This is a stronger check than the content type: the server
   can lie about the type, but not about the bytes.)
   - Hint: `data[:3] == b"\xff\xd8\xff"`. Why `[:3]` and not `[0]`, `[1]`, `[2]`?
4. **`write_atomically(path, content)`**. The test also makes `os.replace`
   fail on purpose, and checks the old file is untouched and no `.part` file
   is left over.
   - Hint: `try` / `except BaseException:` delete the temp file, then `raise`.

## Check yourself

- Why does the temporary file have to be in the same folder as the real one?
- What would happen to the DEMO_KEY allowance if APOD had no cache?
- Why is `except Exception` around the whole function a worse idea than `except httpx.HTTPError` around just the download?
- At 11 PM on December 9 in Toronto, which APOD date does the app ask for first?
