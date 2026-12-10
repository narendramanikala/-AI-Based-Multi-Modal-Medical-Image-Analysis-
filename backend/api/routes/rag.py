"""
RAG Medical Evidence Route: /api/rag/retrieve
"""
from fastapi import APIRouter, Query
from ...models.schemas import RAGRetrieveResponse
from ...services.rag_retrieval import rag_service

router = APIRouter(prefix="/rag", tags=["RAG Medical Evidence"])

@router.get("/retrieve", response_model=RAGRetrieveResponse)
async def retrieve_evidence(
    condition: str = Query("Pneumonia"),
    query: str = Query("")
):
    return rag_service.retrieve_evidence(condition=condition, query=query)
