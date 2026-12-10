"""Answers for lesson 6."""

import math
import re


def parse_plain(ra: str, dec: str) -> tuple[float, float] | None:
    try:
        ra_h, dec_d = float(ra), float(dec)
    except ValueError:
        return None
    if not (math.isfinite(ra_h) and 0 <= ra_h < 24 and math.isfinite(dec_d) and -90 <= dec_d <= 90):
        raise ValueError("Right ascension must be 0 to 24 hours, and declination -90 to 90 degrees")
    return ra_h, dec_d


def parse_sexagesimal(text: str) -> float:
    m = re.fullmatch(r"([+-]?)(\d+)[hd:](\d+)[m:]([\d.]+)s?", text.strip())
    if not m:
        raise ValueError(f"Can't read {text!r}")
    sign = -1 if m.group(1) == "-" else 1
    return sign * (int(m.group(2)) + int(m.group(3)) / 60 + float(m.group(4)) / 3600)


def parse_position(ra: str, dec: str) -> tuple[float, float]:
    plain = parse_plain(ra, dec)
    if plain is not None:
        return plain
    ra_h, dec_d = parse_sexagesimal(ra), parse_sexagesimal(dec)
    return parse_plain(str(ra_h), str(dec_d))
