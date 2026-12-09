"""Answers for lesson 3."""

import re


def catalog_number(name: str | None, prefix: str) -> int | None:
    m = re.fullmatch(rf"{prefix}\s*(\d+)", (name or "").strip())
    return int(m.group(1)) if m else None


def gliese_key(name: str) -> str:
    return re.sub(r"^(Gl|GJ)\s*", "GJ ", name.strip())


def match_planet(planet: dict, by_hip: dict, by_hd: dict, by_gl: dict) -> int | None:
    hip = catalog_number(planet.get("hip_name"), "HIP")
    if hip in by_hip:
        return by_hip[hip]
    hd = catalog_number(planet.get("hd_name"), "HD")
    if hd in by_hd:
        return by_hd[hd]
    return by_gl.get(gliese_key(planet.get("hostname") or ""))


ADQL = "select pl_name, hostname, pl_orbper from pscomppars where sy_dist < 10"
