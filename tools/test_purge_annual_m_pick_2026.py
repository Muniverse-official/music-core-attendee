"""Dry-run and deletion-order checks for the 2026 ANNUAL M PICK purge."""
from __future__ import annotations

import importlib.util
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch


spec = importlib.util.spec_from_file_location(
    "annual_purge", Path(__file__).with_name("purge_annual_m_pick_2026.py")
)
purge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(purge)


class PurgeTest(unittest.TestCase):
    def test_exact_count(self):
        with patch.object(purge, "request", return_value=(200, {"Content-Range": "0-0/1234"}, "[]")):
            self.assertEqual(purge.count("https://example.invalid", "key", "annual_m_pick_winners", "id"), 1234)

    def test_dry_run_does_not_write(self):
        calls = []

        def fake_request(_base, _key, path, method="GET", body=None, headers=None):
            calls.append((method, path))
            if "attendee_rounds" in path:
                return 200, {}, '[{"id":"round-1","config":{"event_date":"2026-12-31"},"is_public":true}]'
            return 200, {"Content-Range": "0-0/1"}, "[]"

        with patch.dict(os.environ, {"SUPABASE_URL": "https://example.invalid", "SUPABASE_SERVICE_ROLE_KEY": "test"}), \
             patch.object(sys, "argv", ["purge_annual_m_pick_2026.py"]), \
             patch.object(purge, "request", side_effect=fake_request):
            self.assertEqual(purge.main(), 0)
        self.assertTrue(calls)
        self.assertTrue(all(method == "GET" for method, _ in calls))

    def test_apply_closes_round_before_deleting_and_verifies(self):
        calls = []
        deleted = False

        def fake_request(_base, _key, path, method="GET", body=None, headers=None):
            nonlocal deleted
            calls.append((method, path, body))
            if "attendee_rounds" in path and method == "GET":
                return 200, {}, '[{"id":"round-1","config":{"event_date":"2026-12-31"},"is_public":true}]'
            if method == "DELETE":
                deleted = True
            return 200, {"Content-Range": "*/0" if deleted else "0-0/1"}, "[]"

        with patch.dict(os.environ, {"SUPABASE_URL": "https://example.invalid", "SUPABASE_SERVICE_ROLE_KEY": "test"}), \
             patch.object(sys, "argv", ["purge_annual_m_pick_2026.py", "--apply", "--confirm", purge.CONFIRMATION]), \
             patch.object(purge, "request", side_effect=fake_request):
            self.assertEqual(purge.main(), 0)
        writes = [(method, path, body) for method, path, body in calls if method != "GET"]
        self.assertEqual(writes[0][0], "PATCH")
        self.assertIn("attendee_rounds", writes[0][1])
        self.assertIn("annual_m_pick_winners", writes[-2][1])
        self.assertEqual(writes[-1][1], "/storage/v1/object/attendee-public-config")
        self.assertEqual(writes[-1][2], {"prefixes": ["annual_m_pick.json"]})


if __name__ == "__main__":
    unittest.main()
