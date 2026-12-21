from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import get_admin
from app.models import Categoria, Pedido, PedidoItem, Producto, Usuario, Variante
from app.schemas import (
    AjusteStock,
    CambioEstadoPedido,
    EstadoPedido,
    PedidoAdminOut,
    ProductoAdminCrear,
    ProductoAdminEditar,
    ProductoAdminOut,
    UsuarioOut,
    VarianteAdminCrear,
    VarianteAdminEditar,
    VarianteOut,
)

import logging

router = APIRouter(
    prefix="/admin",
    tags=["Administración"],
    dependencies=[Depends(get_admin)],
)

logger = logging.getLogger(__name__)


def buscar_producto(db: Session, producto_id: int) -> Producto:
    producto = db.scalars(
        select(Producto)
        .where(Producto.id == producto_id)
        .options(selectinload(Producto.categoria), selectinload(Producto.variantes))
    ).first()
    if producto is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return producto


def verificar_categoria(db: Session, categoria_id: int) -> None:
    if db.get(Categoria, categoria_id) is None:
        raise HTTPException(status_code=422, detail=f"La categoría {categoria_id} no existe")


def guardar(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        logger.warning("La base rechazó los datos: %s", error.orig)
        raise HTTPException(
            status_code=422,
            detail="Los datos no cumplen las reglas de la base de datos",
        )

# ----- Usuarios -----

@router.get("/usuarios", response_model=list[UsuarioOut])
def listar_usuarios(db: Session = Depends(get_db)):
    return db.scalars(select(Usuario).order_by(Usuario.id)).all()


# ----- Productos -----

@router.get("/productos", response_model=list[ProductoAdminOut])
def listar_productos_admin(db: Session = Depends(get_db)):
    consulta = (
        select(Producto)
        .options(selectinload(Producto.categoria), selectinload(Producto.variantes))
        .order_by(Producto.id)
    )
    return db.scalars(consulta).all()

@router.get("/productos/{producto_id}", response_model=ProductoAdminOut)
def obtener_producto_admin(producto_id: int, db: Session = Depends(get_db)):
    return buscar_producto(db, producto_id)


@router.post("/productos", response_model=ProductoAdminOut, status_code=status.HTTP_201_CREATED)
def crear_producto(datos: ProductoAdminCrear, db: Session = Depends(get_db)):
    verificar_categoria(db, datos.categoria_id)

    producto = Producto(**datos.model_dump())
    db.add(producto)
    guardar(db)

    return buscar_producto(db, producto.id)


@router.patch("/productos/{producto_id}", response_model=ProductoAdminOut)
def editar_producto(producto_id: int, datos: ProductoAdminEditar, db: Session = Depends(get_db)):
    producto = buscar_producto(db, producto_id)
    cambios = datos.model_dump(exclude_unset=True)

    if "categoria_id" in cambios:
        verificar_categoria(db, cambios["categoria_id"])

    # La regla de precios se revisa con los valores finales,
    # combinando lo que cambia con lo que ya estaba
    precio = cambios.get("precio", producto.precio)
    precio_anterior = cambios.get("precio_anterior", producto.precio_anterior)
    if precio_anterior is not None and precio_anterior <= precio:
        raise HTTPException(
            status_code=422,
            detail="El precio anterior tiene que ser mayor que el precio actual",
        )

    for campo, valor in cambios.items():
        setattr(producto, campo, valor)

    guardar(db)
    return buscar_producto(db, producto.id)

# ----- Variantes y stock -----

def buscar_variante(db: Session, variante_id: int, bloquear: bool = False) -> Variante:
    consulta = select(Variante).where(Variante.id == variante_id)
    if bloquear:
        consulta = consulta.with_for_update()
    variante = db.scalars(consulta).first()
    if variante is None:
        raise HTTPException(status_code=404, detail="Variante no encontrada")
    return variante


def verificar_combinacion_libre(
    db: Session, producto_id: int, talle: str, color: str, excepto_id: int | None = None
) -> None:
    consulta = select(Variante.id).where(
        Variante.producto_id == producto_id,
        Variante.talle == talle,
        Variante.color == color,
    )
    if excepto_id is not None:
        consulta = consulta.where(Variante.id != excepto_id)
    if db.scalar(consulta) is not None:
        raise HTTPException(
            status_code=409,
            detail=f"El producto ya tiene una variante talle {talle}, color {color}",
        )


@router.post(
    "/productos/{producto_id}/variantes",
    response_model=VarianteOut,
    status_code=status.HTTP_201_CREATED,
)
def crear_variante(producto_id: int, datos: VarianteAdminCrear, db: Session = Depends(get_db)):
    buscar_producto(db, producto_id)  # 404 si el producto no existe
    verificar_combinacion_libre(db, producto_id, datos.talle, datos.color)

    variante = Variante(producto_id=producto_id, **datos.model_dump())
    db.add(variante)
    guardar(db)
    return variante


@router.patch("/variantes/{variante_id}", response_model=VarianteOut)
def editar_variante(variante_id: int, datos: VarianteAdminEditar, db: Session = Depends(get_db)):
    variante = buscar_variante(db, variante_id, bloquear=True)
    cambios = datos.model_dump(exclude_unset=True)

    # A diferencia de la descripción de un producto, estos campos no pueden quedar vacíos
    if any(valor is None for valor in cambios.values()):
        raise HTTPException(status_code=422, detail="Talle, color y stock no pueden quedar vacíos")

    if "talle" in cambios or "color" in cambios:
        verificar_combinacion_libre(
            db,
            variante.producto_id,
            cambios.get("talle", variante.talle),
            cambios.get("color", variante.color),
            excepto_id=variante.id,
        )

    for campo, valor in cambios.items():
        setattr(variante, campo, valor)

    guardar(db)
    return variante


@router.post("/variantes/{variante_id}/ajustar-stock", response_model=VarianteOut)
def ajustar_stock(variante_id: int, datos: AjusteStock, db: Session = Depends(get_db)):
    # Un solo UPDATE que suma y verifica en la base, sin leer el stock antes
    nuevo_stock = db.scalar(
        update(Variante)
        .where(Variante.id == variante_id, Variante.stock + datos.cantidad >= 0)
        .values(stock=Variante.stock + datos.cantidad)
        .returning(Variante.stock)
        .execution_options(synchronize_session=False)
    )

    if nuevo_stock is None:
        db.rollback()
        variante = buscar_variante(db, variante_id)  # 404 si no existe
        raise HTTPException(
            status_code=409,
            detail=f"No se pueden restar {-datos.cantidad} unidades: hay {variante.stock} en stock",
        )

    guardar(db)
    return buscar_variante(db, variante_id)


@router.delete("/variantes/{variante_id}", status_code=status.HTTP_204_NO_CONTENT)
def borrar_variante(variante_id: int, db: Session = Depends(get_db)):
    variante = buscar_variante(db, variante_id, bloquear=True)

    vendida = db.scalar(
        select(PedidoItem.id).where(PedidoItem.variante_id == variante_id).limit(1)
    )
    if vendida is not None:
        raise HTTPException(
            status_code=409,
            detail="Esta variante ya se vendió y no se puede borrar. Dejá su stock en 0.",
        )

    db.delete(variante)
    guardar(db)

# ----- Pedidos -----

TRANSICIONES = {
    "pendiente": {"cancelado"},
    "pagado": {"enviado", "cancelado"},
    "enviado": set(),
    "cancelado": set(),
}

OPCIONES_PEDIDO = (
    selectinload(Pedido.usuario),
    selectinload(Pedido.items).selectinload(PedidoItem.variante).selectinload(Variante.producto),
)


def devolver_stock(db: Session, pedido: Pedido) -> None:
    ids = [item.variante_id for item in pedido.items]
    variantes = db.scalars(
        select(Variante).where(Variante.id.in_(ids)).order_by(Variante.id).with_for_update()
    ).all()
    por_id = {variante.id: variante for variante in variantes}

    for item in pedido.items:
        por_id[item.variante_id].stock += item.cantidad


@router.get("/pedidos", response_model=list[PedidoAdminOut])
def listar_pedidos_admin(estado: EstadoPedido | None = None, db: Session = Depends(get_db)):
    consulta = select(Pedido).options(*OPCIONES_PEDIDO).order_by(Pedido.creado_en.desc())
    if estado is not None:
        consulta = consulta.where(Pedido.estado == estado)
    return db.scalars(consulta).all()


@router.patch("/pedidos/{pedido_id}/estado", response_model=PedidoAdminOut)
def cambiar_estado_pedido(pedido_id: int, datos: CambioEstadoPedido, db: Session = Depends(get_db)):
    # Bloqueamos el pedido: si el webhook lo está tocando, esperamos a que termine
    pedido = db.scalars(select(Pedido).where(Pedido.id == pedido_id).with_for_update()).first()
    if pedido is None:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")

    # ¿Cambió mientras el administrador lo miraba?
    if pedido.estado != datos.desde:
        raise HTTPException(
            status_code=409,
            detail=f"El pedido cambió mientras lo mirabas: ahora está '{pedido.estado}'. Recargá la página.",
        )

    if datos.hasta not in TRANSICIONES.get(pedido.estado, set()):
        raise HTTPException(
            status_code=409,
            detail=f"Un pedido '{pedido.estado}' no puede pasar a '{datos.hasta}'",
        )

    if pedido.estado == "pagado" and datos.hasta == "cancelado":
        devolver_stock(db, pedido)
        logger.warning(
            "Pedido %s cancelado después de pagarse: devolvé el dinero desde Mercado Pago (pago %s)",
            pedido.id, pedido.mp_payment_id,
        )

    pedido.estado = datos.hasta
    guardar(db)

    return db.scalars(select(Pedido).where(Pedido.id == pedido_id).options(*OPCIONES_PEDIDO)).one()