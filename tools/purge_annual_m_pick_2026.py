#!/usr/bin/env python3
"""Purge the 2026 ANNUAL M PICK attendee records after the show actually ends.

Dry run by default. Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
The operator must confirm the live show has ended before using --apply.
"""
from __future__ import annotations

import argparse
import json
import os
import urllib.error
import urllib.parse
import urllib.request


EVENT_DATE = "2026-12-31"
PROGRAM = "annual_m_pick"
CONFIRMATION = "PURGE_ANNUAL_M_PICK_2026-12-31"
BUCKET = "attendee-public-config"
OBJECT = "annual_m_pick.json"


def request(base: str, key: str, path: str, method: str = "GET", body: dict | None = None,
            headers: dict[str, str] | None = None) -> tuple[int, dict, str]:
    payload = None if body is None else json.dumps(body).encode("utf-8")
    req = urllib.request.Request(f"{base}{path}", data=payload, method=method)
    req.add_header("apikey", key)
    req.add_header("Authorization", f"Bearer {key}")
    req.add_header("Accept", "application/json")
    if payload is not None:
        req.add_header("Content-Type", "application/json")
    for name, value in (headers or {}).items():
        req.add_header(name, value)
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            return response.status, dict(response.headers), response.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Supabase HTTP {exc.code} at {path}: {detail[:400]}") from exc


def table_path(table: str, **filters: str) -> str:
    return "/rest/v1/" + table + "?" + urllib.parse.urlencode(filters)


def count(base: str, key: str, table: str, select: str, **filters: str) -> int:
    path = table_path(table, select=select, limit="1", **filters)
    _, headers, _ = request(base, key, path, headers={"Prefer": "count=exact"})
    content_range = next((value for name, value in headers.items() if name.lower() == "content-range"), "")
    if "/" not in content_range or not content_range.rsplit("/", 1)[1].isdigit():
        raise RuntimeError(f"Could not verify exact row count for {table}")
    return int(content_range.rsplit("/", 1)[1])


def delete(base: str, key: str, table: str, **filters: str) -> None:
    request(base, key, table_path(table, **filters), method="DELETE")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Perform irreversible deletion after the show has ended")
    parser.add_argument("--confirm", default="", help=f"Required with --apply: {CONFIRMATION}")
    args = parser.parse_args()

    base = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not base or not key:
        raise SystemExit("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required")
    if args.apply and args.confirm != CONFIRMATION:
        raise SystemExit("Confirmation does not match; nothing deleted")

    path = table_path("attendee_rounds", select="id,config,is_public", program=f"eq.{PROGRAM}")
    _, _, raw = request(base, key, path)
    rounds = json.loads(raw or "[]")
    if len(rounds) != 1 or rounds[0]["config"].get("event_date") != EVENT_DATE:
        raise SystemExit("Expected exactly one 2026 ANNUAL M PICK round; no changes made")
    round_id = rounds[0]["id"]

    targets = [
        ("annual_m_pick_winners", "id", {"event_date": f"eq.{EVENT_DATE}"}),
        ("annual_m_pick_attendees", "id", {"event_date": f"eq.{EVENT_DATE}"}),
        ("annual_m_pick_winner_directory", "winner_id", {}),
        ("annual_m_pick_verification_sessions", "id", {}),
        ("annual_m_pick_audit_log", "id", {"id": "gte.0"}),
        ("attendee_console_audit", "id", {"program": f"eq.{PROGRAM}"}),
        ("attendee_rate_buckets", "program", {"program": f"eq.{PROGRAM}"}),
    ]
    print(f"2026 ANNUAL M PICK round: {round_id}")
    print("Database rows scheduled for deletion:")
    for table, select, filters in targets:
        print(f"- {table}: {count(base, key, table, select, **filters)}")
    print(f"Required confirmation: {CONFIRMATION}")
    if not args.apply:
        print("Dry run only. Run --apply only when the live show has actually ended.")
        return 0

    # Closing the public round first prevents new registrations during deletion.
    request(base, key, table_path("attendee_rounds", id=f"eq.{round_id}"), method="PATCH",
            body={"is_public": False})
    delete(base, key, "annual_m_pick_audit_log", id="gte.0")
    delete(base, key, "attendee_console_audit", program=f"eq.{PROGRAM}")
    delete(base, key, "attendee_rate_buckets", program=f"eq.{PROGRAM}")
    # The winner foreign keys cascade to directory, attendees and sessions.
    delete(base, key, "annual_m_pick_winners", event_date=f"eq.{EVENT_DATE}")

    for table, select, filters in targets:
        remaining = count(base, key, table, select, **filters)
        if remaining:
            raise RuntimeError(f"Purge incomplete: {table} still contains {remaining} row(s)")

    request(base, key, f"/storage/v1/object/{BUCKET}", method="DELETE",
            body={"prefixes": [OBJECT]})
    print("Database purge verified; public configuration removal accepted by Storage. Remove downloaded CSVs and other copies separately.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
