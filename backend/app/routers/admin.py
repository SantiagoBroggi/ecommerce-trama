from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import get_admin
from app.models import Categoria, PedidoItem, Producto, Usuario, Variante
from app.schemas import (
    AjusteStock,
    ProductoAdminCrear,
    ProductoAdminEditar,
    ProductoAdminOut,
    UsuarioOut,
    VarianteAdminCrear,
    VarianteAdminEditar,
    VarianteOut,
)

router = APIRouter(
    prefix="/admin",
    tags=["Administración"],
    dependencies=[Depends(get_admin)],
)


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
    except IntegrityError:
        db.rollback()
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