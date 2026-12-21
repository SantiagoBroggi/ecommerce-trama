import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.database import get_db
from app.mercadopago import ErrorMercadoPago, firma_valida, RecursoNoEncontrado
from app.pagos import procesar_order, procesar_pago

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

    try:
        if tipo == "order" and data_id:
            procesar_order(db, data_id)
        elif tipo == "payment" and data_id:
            procesar_pago(db, data_id)
    except RecursoNoEncontrado as error:
        # No tiene sentido que Mercado Pago lo reintente: no va a aparecer
        logger.warning("Aviso ignorado: %s", error)
    except ErrorMercadoPago as error:
        logger.error("No se pudo consultar %s %s: %s", tipo, data_id, error)
        raise HTTPException(status_code=503, detail="No se pudo procesar el aviso")
    except ErrorMercadoPago as error:
        logger.error("No se pudo consultar %s %s: %s", tipo, data_id, error)
        raise HTTPException(status_code=503, detail="No se pudo procesar el aviso")

    return {"recibido": True}