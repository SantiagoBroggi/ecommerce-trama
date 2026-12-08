from enum import Enum
from math import ceil
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Categoria, Producto
from app.schemas import ProductoDetalleOut, ProductosPagina

router = APIRouter(prefix="/productos", tags=["Productos"])


class Orden(str, Enum):
    recientes = "recientes"
    precio_asc = "precio_asc"
    precio_desc = "precio_desc"
    nombre = "nombre"


@router.get("", response_model=ProductosPagina)
def listar_productos(
    categoria: str | None = None,
    q: Annotated[str | None, Query(min_length=2)] = None,
    precio_min: Annotated[float | None, Query(ge=0)] = None,
    precio_max: Annotated[float | None, Query(ge=0)] = None,
    orden: Orden = Orden.recientes,
    pagina: Annotated[int, Query(ge=1)] = 1,
    por_pagina: Annotated[int, Query(ge=1, le=50)] = 12,
    db: Session = Depends(get_db),
):
    consulta = select(Producto).where(Producto.activo == True)

    if categoria:
        consulta = consulta.join(Producto.categoria).where(Categoria.slug == categoria)
    if q:
        consulta = consulta.where(Producto.nombre.ilike(f"%{q}%"))
    if precio_min is not None:
        consulta = consulta.where(Producto.precio >= precio_min)
    if precio_max is not None:
        consulta = consulta.where(Producto.precio <= precio_max)

    total = db.scalar(select(func.count()).select_from(consulta.subquery()))

    criterios = {
        Orden.recientes: Producto.creado_en.desc(),
        Orden.precio_asc: Producto.precio.asc(),
        Orden.precio_desc: Producto.precio.desc(),
        Orden.nombre: Producto.nombre.asc(),
    }
    consulta = (
        consulta.order_by(criterios[orden], Producto.id)
        .options(selectinload(Producto.categoria))
        .offset((pagina - 1) * por_pagina)
        .limit(por_pagina)
    )
    productos = db.scalars(consulta).all()

    return {
        "items": productos,
        "total": total,
        "pagina": pagina,
        "por_pagina": por_pagina,
        "paginas": ceil(total / por_pagina),
    }


@router.get("/{producto_id}", response_model=ProductoDetalleOut)
def obtener_producto(producto_id: int, db: Session = Depends(get_db)):
    consulta = (
        select(Producto)
        .where(Producto.id == producto_id, Producto.activo == True)
        .options(selectinload(Producto.categoria), selectinload(Producto.variantes))
    )
    producto = db.scalars(consulta).first()

    if producto is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    return producto