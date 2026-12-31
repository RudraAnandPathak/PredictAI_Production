"""Document analyst API: ask one uploaded document a question and get an answer that cites its pages."""
from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field, StrictBool

from ...core.envelope import success
from ...core.request_context import request_id_from_scope
from ...modules.identity.authorization import Principal
from ...modules.phase7 import Phase7Services
from ..deps import enforce_csrf, get_p7, require_principal

router = APIRouter(tags=["documents"], dependencies=[Depends(enforce_csrf)])


class AskDocumentBody(BaseModel):
    question: str = Field(max_length=2000)
    history: List[str] = Field(default_factory=list, max_length=20, description="Earlier questions in this chat, oldest first")
    use_ai: StrictBool = True


@router.post("/assets/{asset_id}/ask-document", summary="Ask one document a question; the answer cites its pages")
def ask_document(asset_id: str, body: AskDocumentBody, request: Request, principal: Principal = Depends(require_principal), p7: Phase7Services = Depends(get_p7)) -> dict:
    return success(p7.documents.ask(principal, asset_id, body.question, history=body.history, use_ai=body.use_ai), request_id_from_scope(request.scope))
