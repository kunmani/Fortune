import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "py"))

import bridge  # noqa: E402


def call(name, **payload):
    return json.loads(bridge.call(name, json.dumps(payload)))


class BridgeTest(unittest.TestCase):
    def test_chart_lunar_birth(self):
        r = call("chart", year=1948, month=3, day=15, hour=8, minute=0, gender="여", city="부산", calendar="lunar")
        self.assertTrue(r["ok"])
        self.assertEqual(r["data"]["input"]["solar"][:10], "1948-04-23")

    def test_chart_bad_date_gives_message(self):
        r = call("chart", year=1950, month=2, day=30, hour=1, minute=0, gender="남")
        self.assertFalse(r["ok"])
        self.assertIn("생년월일", r["error"])

    def test_sonless_days_end_in_9_or_0(self):
        rows = call("month", year=2026, month=12)["data"]
        self.assertEqual(len(rows), 31)
        for row in rows:
            self.assertEqual(row["sonless"], row["lunar_day"] % 10 in (9, 0))

    def test_anniversaries(self):
        items = [
            {"title": "설날", "month": 1, "day": 1, "calendar": "lunar"},
            {"title": "성탄절", "month": 12, "day": 25, "calendar": "solar"},
        ]
        rows = call("anniversaries", items=items, today="2026-12-04")["data"]
        self.assertEqual([(r["title"], r["next"]) for r in rows], [("성탄절", "2026-12-25"), ("설날", "2027-02-07")])
        self.assertEqual(rows[0]["dday"], 21)


if __name__ == "__main__":
    unittest.main()
