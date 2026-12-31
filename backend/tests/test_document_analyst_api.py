"""Gemini over HTTP, through the real routes. These exist because the analyst's Gemini wiring once passed its service tests while the HTTP route never connected the Brain."""
import unittest
from unittest import mock

try:
    from test_analytics_api import AnalyticsApiBase
except unittest.SkipTest:
    raise

from app.modules.brain import BrainService
from app.modules.providers import BreakerBoard, ProviderService
from brain_support import PUBLIC, GeminiFactory, GeminiFake
from fixtures import pdf
from research_support import RIVER_DOC
from test_analytics_gemini import first_figure
from web_support import FakeWeb


class GeminiOverHttp(AnalyticsApiBase):
    def setUp(self):
        super().setUp()
        web = FakeWeb()
        web.__enter__()
        self.addCleanup(lambda: web.__exit__())
        self.gem = GeminiFake(web)
        factory = GeminiFactory(self.gem)
        for target in ("app.modules.research.container.AdapterFactory", "app.modules.providers.service.AdapterFactory"):
            p = mock.patch(target, lambda *a, **k: factory)
            p.start()
            self.addCleanup(p.stop)
        h = self.api.h
        owner, _ = h.make_owner("boss@example.com")
        ctx = h.services().ctx
        BrainService(ctx, ProviderService(ctx, BreakerBoard(h.clock), factory, resolver=PUBLIC), None).setup_gemini(owner, model="gemini-fake-flash")
        self.doc = self.upload(self.alice, self.pid, "river.pdf", pdf(RIVER_DOC))

    def test_ask_document_answers_and_is_private(self):
        self.gem.answer = lambda req: "The river rose by 2.4 metres on Tuesday after heavy rainfall [S1]."
        path = f"/assets/{self.doc}/ask-document"
        r = self.alice("POST", path, {"question": "How high did the river rise?"})
        self.assertEqual(r.status_code, 200, r.text)
        d = r.json()["data"]
        self.assertEqual((d["mode"], d["ai"]["provider"], d["citations"][0]["page_start"]), ("ai", "gemini", 1), d)
        self.assertEqual(self.bob("POST", path, {"question": "How high?"}).status_code, 404)
        self.assertEqual(self.alice("POST", path, {"question": " "}).status_code, 422)
        self.assertEqual(self.alice("POST", f"/assets/{self.asset}/ask-document", {"question": "x"}).status_code, 422)      # a dataset is not a document
        self.assertEqual(self.api.call("POST", path, {"question": "x"}, csrf=False).status_code, 401)

    def test_the_dataset_analyst_reaches_gemini_and_the_screen_is_told_so(self):
        self.gem.answer = lambda req: f"On average the figure is {first_figure(req)}."
        info = self.alice("GET", "/assistant/provider").json()["data"]
        self.assertEqual((info["available"], info["provider"], info["data_leaves_server"]), (True, "gemini", True))
        r = self.alice("POST", f"/assets/{self.asset}/assistant/ask", {"question": "what is the average spend", "use_ai": True}).json()["data"]
        self.assertTrue(r["answer"]["ai"]["used"], r["answer"]["ai"])
        self.assertEqual(len(self.gem.requests), 1)


if __name__ == "__main__":
    unittest.main()
