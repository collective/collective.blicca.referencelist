"""Browser tests: each test runs one script of ``e2e/`` against a site of its own.

Run them with ``uv run --frozen --extra test invoke e2e``.
"""

from pathlib import Path

from plone.blicca.auroraeditor import e2e

from collective.blicca.referencelist.testing import E2E_TESTING


class TestBrowser(e2e.BrowserScriptTestCase):
    layer = E2E_TESTING
    e2e_dir = Path(__file__).parents[5] / "e2e"

    def test_installed_blocks(self):
        self.run_script(
            "installed-blocks.e2e.js", expect_blocks=("plone-collective.referencelist",)
        )

    def test_references_picker(self):
        self.run_script("references-picker.e2e.js")

    def test_card_link(self):
        self.run_script("card-link.e2e.js")
