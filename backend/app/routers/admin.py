from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import get_admin
from app.models import Categoria, Producto, Usuario
from app.schemas import ProductoAdminCrear, ProductoAdminEditar, ProductoAdminOut, UsuarioOut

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