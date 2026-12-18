import logging

from fastapi import APIRouter, HTTPException, Request

from app.mercadopago import firma_valida

router = APIRouter(prefix="/webhooks", tags=["Webhooks"])
logger = logging.getLogger(__name__)


@router.post("/mercadopago")
def webhook_mercadopago(request: Request):
    data_id = request.query_params.get("data.id")
    tipo = request.query_params.get("type")

    if not firma_valida(
        request.headers.get("x-signature"),
        request.headers.get("x-request-id"),
        data_id,
    ):
        logger.warning("Webhook con firma inválida (type=%s, data.id=%s)", tipo, data_id)

        raise HTTPException(status_code=401, detail="Firma inválida")

    logger.info("Webhook de Mercado Pago verificado: type=%s, data.id=%s", tipo, data_id)
    return {"recibido": True}