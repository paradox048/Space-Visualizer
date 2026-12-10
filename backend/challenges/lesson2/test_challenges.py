from datetime import date, datetime, timedelta, timezone

import pytest

from challenges.lesson2.challenges import apod_day, days_to_try, is_jpeg, write_atomically


def test_1_before_and_after_midnight_eastern():
    utc = timezone.utc
    assert apod_day(datetime(2026, 12, 9, 4, 59, tzinfo=utc)) == date(2026, 12, 8)
    assert apod_day(datetime(2026, 12, 9, 5, 0, tzinfo=utc)) == date(2026, 12, 9)


def test_1_any_time_zone():
    # 23:30 in Toronto (UTC-5) on the 8th is 04:30 UTC on the 9th: still the 8th's picture.
    toronto = timezone(timedelta(hours=-5))
    assert apod_day(datetime(2026, 12, 8, 23, 30, tzinfo=toronto)) == date(2026, 12, 8)
    # 9:00 in Tokyo (UTC+9) on the 10th is 00:00 UTC on the 10th: still the 9th's.
    tokyo = timezone(timedelta(hours=9))
    assert apod_day(datetime(2026, 12, 10, 9, 0, tzinfo=tokyo)) == date(2026, 12, 9)


def test_2_today_then_yesterday():
    assert days_to_try(date(2026, 3, 1)) == [date(2026, 3, 1), date(2026, 2, 28)]


def test_3_magic_numbers():
    assert is_jpeg(b"\xff\xd8\xff\xe0\x00\x10JFIF")
    assert not is_jpeg(b"<!DOCTYPE html><html>Sign in to Wi-Fi")
    assert not is_jpeg(b"\x89PNG\r\n")
    assert not is_jpeg(b"")


def test_4_writes_and_cleans_up(tmp_path):
    target = tmp_path / "cache" / "m42.jpg"
    write_atomically(target, b"first")
    write_atomically(target, b"second")
    assert target.read_bytes() == b"second"
    assert [p.name for p in target.parent.iterdir()] == ["m42.jpg"]


def test_4_a_failed_write_leaves_the_old_file(tmp_path, monkeypatch):
    import os

    target = tmp_path / "m42.jpg"
    target.write_bytes(b"good picture")

    def broken_replace(*args):
        raise OSError("disk unplugged")

    monkeypatch.setattr(os, "replace", broken_replace)
    with pytest.raises(OSError):
        write_atomically(target, b"half a pict")
    assert target.read_bytes() == b"good picture"
    assert [p.name for p in tmp_path.iterdir()] == ["m42.jpg"]
