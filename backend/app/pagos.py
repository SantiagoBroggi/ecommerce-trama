import logging
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.mercadopago import obtener_order, obtener_pago
from app.models import Pedido, Variante

logger = logging.getLogger(__name__)


# ----- Piezas compartidas -----

def _bloquear_pedido(db: Session, referencia: str, origen: str) -> Pedido | None:
    if not referencia.isdigit():
        logger.warning("%s sin un pedido asociado (external_reference=%r)", origen, referencia)
        return None

    pedido = db.scalars(
        select(Pedido)
        .where(Pedido.id == int(referencia))
        .with_for_update()
        .execution_options(populate_existing=True)
    ).first()

    if pedido is None:
        logger.warning("%s apunta al pedido %s, que no existe", origen, referencia)
    return pedido


def _ya_procesado(pedido: Pedido, pagado: bool, origen: str) -> bool:
    if pedido.estado == "pendiente":
        return False

    if pedido.estado == "cancelado" and pagado:
        logger.error(
            "Llegó un pago (%s) para el pedido %s, que está CANCELADO: devolvé el dinero desde Mercado Pago",
            origen, pedido.id,
        )
    else:
        logger.info("Pedido %s ya estaba '%s': aviso ignorado (%s)", pedido.id, pedido.estado, origen)
    return True


def _marcar_pagado(db: Session, pedido: Pedido, monto: Decimal, pago_id: str | None, origen: str) -> None:
    if monto < pedido.total:
        logger.error("Pedido %s: se pagaron $%s pero el total es $%s (%s)", pedido.id, monto, pedido.total, origen)
        return

    # Descontar el stock, bloqueando las variantes (siempre en el mismo orden)
    ids = [item.variante_id for item in pedido.items]
    variantes = db.scalars(
        select(Variante).where(Variante.id.in_(ids)).order_by(Variante.id).with_for_update()
    ).all()
    por_id = {variante.id: variante for variante in variantes}

    for item in pedido.items:
        variante = por_id[item.variante_id]
        if variante.stock < item.cantidad:
            logger.error(
                "Pedido %s PAGADO SIN STOCK SUFICIENTE: variante %s tenía %s y se pidieron %s. Revisar a mano.",
                pedido.id, variante.id, variante.stock, item.cantidad,
            )
        variante.stock = max(variante.stock - item.cantidad, 0)

    pedido.mp_payment_id = pago_id
    pedido.estado = "pagado"
    db.commit()
    logger.info("Pedido %s marcado como PAGADO (%s)", pedido.id, origen)


# ----- Avisos de tipo "order" -----

def procesar_order(db: Session, order_id: str) -> None:
    order = obtener_order(order_id)
    origen = f"order {order_id}"

    pedido = _bloquear_pedido(db, order.get("external_reference") or "", origen)
    if pedido is None:
        return

    if pedido.mp_order_id != order_id:
        logger.warning("La order %s no coincide con la del pedido %s", order_id, pedido.id)
        return

    pagada = order.get("status") == "processed" and order.get("status_detail") == "accredited"
    if _ya_procesado(pedido, pagada, origen):
        return

    if not pagada:
        logger.info(
            "Order %s en estado %s/%s: el pedido %s sigue pendiente",
            order_id, order.get("status"), order.get("status_detail"), pedido.id,
        )
        return

    pagos = (order.get("transactions") or {}).get("payments") or []
    pago_id = str(pagos[0].get("id")) if pagos else None
    monto = Decimal(str(order.get("total_paid_amount") or "0"))
    _marcar_pagado(db, pedido, monto, pago_id, origen)


# ----- Avisos de tipo "pago" y verificación de respaldo -----

def procesar_pago(db: Session, pago_id: str, pedido_esperado: int | None = None) -> None:
    pago = obtener_pago(pago_id)
    origen = f"pago {pago_id}"
    referencia = str(pago.get("external_reference") or "")

    # Si nos piden verificar un pedido concreto, el pago tiene que ser de ese pedido
    if pedido_esperado is not None and referencia != str(pedido_esperado):
        logger.warning("El %s es del pedido %r, no del %s", origen, referencia, pedido_esperado)
        return

    pedido = _bloquear_pedido(db, referencia, origen)
    if pedido is None:
        return

    aprobado = pago.get("status") == "approved"
    if _ya_procesado(pedido, aprobado, origen):
        return

    if not aprobado:
        logger.info("Pago %s en estado %s: el pedido %s sigue pendiente", pago_id, pago.get("status"), pedido.id)
        return

    monto = Decimal(str(pago.get("transaction_amount") or "0"))
    _marcar_pagado(db, pedido, monto, str(pago.get("id")), origen)