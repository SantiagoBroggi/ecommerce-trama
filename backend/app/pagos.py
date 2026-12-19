import logging
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.mercadopago import obtener_order
from app.models import Pedido, Variante

logger = logging.getLogger(__name__)


def procesar_order(db: Session, order_id: str) -> None:
    # 1. Preguntarle a Mercado Pago el estado REAL de la order
    order = obtener_order(order_id)

    referencia = order.get("external_reference") or ""
    if not referencia.isdigit():
        logger.warning("Order %s sin un pedido asociado (external_reference=%r)", order_id, referencia)
        return

    # 2. Buscar el pedido y BLOQUEAR su fila hasta terminar
    pedido = db.scalars(
        select(Pedido).where(Pedido.id == int(referencia)).with_for_update()
    ).first()

    if pedido is None:
        logger.warning("Order %s apunta al pedido %s, que no existe", order_id, referencia)
        return

    if pedido.mp_order_id != order_id:
        logger.warning("La order %s no coincide con la del pedido %s", order_id, pedido.id)
        return

    # 3. Idempotencia: si ya lo procesamos, no hacemos nada
    if pedido.estado != "pendiente":
        if pedido.estado == "cancelado" and order.get("status") == "processed":
            logger.error(
                "Llegó un pago para el pedido %s, que está CANCELADO: devolvé el dinero desde Mercado Pago",
                pedido.id,
            )
        else:
            logger.info("Pedido %s ya estaba '%s': aviso ignorado", pedido.id, pedido.estado)
        return

    # 4. ¿Está pagada de verdad?
    estado, detalle = order.get("status"), order.get("status_detail")
    if estado != "processed" or detalle != "accredited":
        logger.info("Order %s en estado %s/%s: el pedido %s sigue pendiente", order_id, estado, detalle, pedido.id)
        return

    # 5. ¿Pagó el monto correcto?
    pagado = Decimal(str(order.get("total_paid_amount") or "0"))
    if pagado < pedido.total:
        logger.error("Pedido %s: se pagaron $%s pero el total es $%s", pedido.id, pagado, pedido.total)
        return

    # 6. Descontar el stock, bloqueando las variantes (siempre en el mismo orden)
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

    # 7. Marcar el pedido como pagado
    pagos = (order.get("transactions") or {}).get("payments") or []
    pedido.mp_payment_id = pagos[0].get("id") if pagos else None
    pedido.estado = "pagado"

    db.commit()
    logger.info("Pedido %s marcado como PAGADO (order %s)", pedido.id, order_id)