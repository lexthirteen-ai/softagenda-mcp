import shutil
import tempfile
import unittest
from pathlib import Path

from release import ROOT, package, verify


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.source = Path(temp.name) / "checkout"
        shutil.copytree(ROOT, self.source, ignore=shutil.ignore_patterns(".git"))

    def test_reproducible(self):
        verify(self.source, package(ROOT))

    def test_extra_file(self):
        (self.source / ".unexpected").write_text("synthetic")
        self.assertRaises(ValueError, package, self.source)

    def test_modified_fixture(self):
        (self.source / "examples/requests.json").write_text("{}")
        self.assertRaises(ValueError, package, self.source)

    def test_missing_file(self):
        (self.source / "SECURITY.md").unlink()
        self.assertRaises(ValueError, package, self.source)

    def test_link(self):
        (self.source / "alias").symlink_to("README.md")
        self.assertRaises(ValueError, package, self.source)

    def test_inventory(self):
        (self.source / "release/files.json").write_text("{}")
        self.assertRaises(ValueError, package, self.source)

    def test_archive_change(self):
        self.assertRaises(ValueError, verify, self.source, package(self.source) + b"extra")


if __name__ == "__main__":
    unittest.main()
