import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.database import get_db
from app.mercadopago import ErrorMercadoPago, firma_valida
from app.pagos import procesar_order

router = APIRouter(prefix="/webhooks", tags=["Webhooks"])
logger = logging.getLogger(__name__)


@router.post("/mercadopago")
def webhook_mercadopago(request: Request, db: Session = Depends(get_db)):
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

    if tipo == "order" and data_id:
        try:
            procesar_order(db, data_id)
        except ErrorMercadoPago as error:
            logger.error("No se pudo consultar la order %s: %s", data_id, error)
            raise HTTPException(status_code=503, detail="No se pudo procesar el aviso")

    return {"recibido": True}