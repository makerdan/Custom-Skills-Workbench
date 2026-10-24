"""Deterministic regressions for /proc disappearance, without live process control."""
import errno
from pathlib import Path
import unittest
import sys
import tempfile
from unittest.mock import patch

from common import incarnation
from supervisor import LIMITS, run


class ProcessObservationTests(unittest.TestCase):
    def test_disappearing_stat_is_absent_for_enoent_and_esrch(self):
        for error in (FileNotFoundError(errno.ENOENT, "gone"),
                      ProcessLookupError(errno.ESRCH, "gone")):
            with self.subTest(error=type(error).__name__):
                with patch.object(Path, "read_text", side_effect=error):
                    self.assertIsNone(incarnation(123))

    def test_permission_and_io_errors_still_fail_closed(self):
        for error in (PermissionError(errno.EACCES, "denied"),
                      OSError(errno.EIO, "unreadable")):
            with self.subTest(error=type(error).__name__):
                with patch.object(Path, "read_text", side_effect=error):
                    with self.assertRaises(type(error)):
                        incarnation(123)

    def test_surviving_identity_preserves_start_parent_and_group(self):
        fields = ["S", "12", "34", *(["0"] * 16), "5678"]
        with patch.object(Path, "read_text", return_value="123 (name with spaces) " + " ".join(fields)):
            self.assertEqual(incarnation(123), {
                "pid": 123, "start": "5678", "state": "S", "parent": 12, "group": 34,
            })

    def test_real_supervision_completes_short_lived_owned_children(self):
        limits = dict(LIMITS, step_seconds=10, run_seconds=20,
                      installation_seconds=20, cleanup_seconds=2,
                      capture_seconds=2, max_bytes=8192)
        code = (
            "import subprocess,sys\n"
            "children=[subprocess.Popen([sys.executable,'-c','pass']) for _ in range(16)]\n"
            "assert all(p.wait()==0 for p in children)\n"
            "print('owned children completed')\n"
        )
        with tempfile.TemporaryDirectory() as directory:
            result = run([sys.executable, "-B", "-c", code],
                         Path(__file__).resolve().parents[2], Path(directory),
                         lambda *_: None, limits)
            self.assertTrue(result["pass"])
            self.assertTrue(result["healthy_release"])
            self.assertTrue(result["capture_complete"])
            self.assertEqual(result["raw_exit"], 0)
            self.assertIn("owned children completed",
                          (Path(directory) / "raw.log").read_text())


if __name__ == "__main__":
    unittest.main()
