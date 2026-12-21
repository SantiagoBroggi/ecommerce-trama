from decimal import Decimal
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.database import get_db
from app.dependencies import UsuarioActual
from app.models import Pedido, PedidoItem, Variante
from app.pagos import procesar_pago
from app.schemas import PagoOut, PedidoCrear, PedidoOut, VerificacionPago
from app.mercadopago import ErrorMercadoPago, crear_order, RecursoNoEncontrado



router = APIRouter(prefix="/pedidos", tags=["Pedidos"])
logger = logging.getLogger(__name__)


def buscar_pedido(db: Session, pedido_id: int, usuario_id: int) -> Pedido | None:
    consulta = (
        select(Pedido)
        .where(Pedido.id == pedido_id, Pedido.usuario_id == usuario_id)
        .options(
            selectinload(Pedido.items)
            .selectinload(PedidoItem.variante)
            .selectinload(Variante.producto)
        )
    )
    return db.scalars(consulta).first()


@router.post("", response_model=PedidoOut, status_code=status.HTTP_201_CREATED)
def crear_pedido(datos: PedidoCrear, usuario: UsuarioActual, db: Session = Depends(get_db)):
    # 1. Sumar cantidades por variante (por si la misma viene repetida)
    cantidades: dict[int, int] = {}
    for item in datos.items:
        cantidades[item.variante_id] = cantidades.get(item.variante_id, 0) + item.cantidad

    # 2. Traer de la base todas las variantes pedidas, con su producto
    variantes = db.scalars(
        select(Variante)
        .where(Variante.id.in_(cantidades.keys()))
        .options(selectinload(Variante.producto))
    ).all()
    por_id = {variante.id: variante for variante in variantes}

    # 3. Verificar que existan y que haya stock
    problemas = []
    for variante_id, cantidad in cantidades.items():
        variante = por_id.get(variante_id)
        if variante is None or not variante.producto.activo:
            problemas.append(f"El producto {variante_id} ya no está disponible")
        elif variante.stock < cantidad:
            problemas.append(
                f"{variante.producto.nombre} (talle {variante.talle}, {variante.color}): "
                f"quedan {variante.stock} unidades"
            )

    if problemas:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=". ".join(problemas))

    # 4. Armar el pedido con los precios de la base de datos
    pedido = Pedido(usuario_id=usuario.id, direccion_envio=datos.direccion_envio.strip())

    subtotal = Decimal("0")
    for variante_id, cantidad in cantidades.items():
        variante = por_id[variante_id]
        precio = variante.producto.precio
        pedido.items.append(
            PedidoItem(variante_id=variante.id, cantidad=cantidad, precio_unitario=precio)
        )
        subtotal += precio * cantidad

    pedido.costo_envio = Decimal("0") if subtotal >= settings.envio_gratis_desde else settings.costo_envio
    pedido.total = subtotal + pedido.costo_envio

    # 5. Guardar todo junto
    db.add(pedido)
    db.commit()

    return buscar_pedido(db, pedido.id, usuario.id)


@router.get("", response_model=list[PedidoOut])
def listar_pedidos(usuario: UsuarioActual, db: Session = Depends(get_db)):
    consulta = (
        select(Pedido)
        .where(Pedido.usuario_id == usuario.id)
        .options(
            selectinload(Pedido.items)
            .selectinload(PedidoItem.variante)
            .selectinload(Variante.producto)
        )
        .order_by(Pedido.creado_en.desc())
    )
    return db.scalars(consulta).all()


@router.get("/{pedido_id}", response_model=PedidoOut)
def obtener_pedido(pedido_id: int, usuario: UsuarioActual, db: Session = Depends(get_db)):
    pedido = buscar_pedido(db, pedido_id, usuario.id)
    if pedido is None:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    return pedido

@router.post("/{pedido_id}/pago", response_model=PagoOut)
def iniciar_pago(pedido_id: int, usuario: UsuarioActual, db: Session = Depends(get_db)):
    pedido = buscar_pedido(db, pedido_id, usuario.id)
    if pedido is None:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")

    if pedido.estado != "pendiente":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Este pedido ya no está pendiente de pago",
        )

    try:
        order = crear_order(pedido)
    except ErrorMercadoPago as error:
        logger.error("Error de Mercado Pago en el pedido %s: %s", pedido.id, error)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="No pudimos iniciar el pago. Probá de nuevo en unos minutos.",
        )

    pedido.mp_order_id = order["id"]
    db.commit()

    return {"checkout_url": order["checkout_url"]}

@router.post("/{pedido_id}/verificar-pago", response_model=PedidoOut)
def verificar_pago(
    pedido_id: int, datos: VerificacionPago, usuario: UsuarioActual, db: Session = Depends(get_db)
):
    pedido = buscar_pedido(db, pedido_id, usuario.id)
    if pedido is None:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")

    if pedido.estado == "pendiente":
        try:
            procesar_pago(db, datos.pago_id, pedido_esperado=pedido.id)
        except RecursoNoEncontrado:
            raise HTTPException(status_code=404, detail="No encontramos ese pago en Mercado Pago")
        except ErrorMercadoPago as error:
            logger.error("No se pudo verificar el pago %s del pedido %s: %s", datos.pago_id, pedido.id, error)
            raise HTTPException(status_code=502, detail="No pudimos verificar el pago. Probá en unos minutos.")

    return buscar_pedido(db, pedido_id, usuario.id)