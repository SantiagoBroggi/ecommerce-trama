from enum import Enum
from math import ceil
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload 

from app.database import get_db
from app.models import Categoria, Producto
from app.schemas import CategoriaOut, ProductoDetalleOut, ProductoOut, ProductosPagina

# app = FastAPI(...) -> crea la aplicación. Todo lo demás se cuelga de ella.
app = FastAPI(title="TRAMA API")

# @app.get("/") -> es un decorador: le dice a FastAPI "cuando alguien haga un pedido GET a la dirección /, ejecutá la función de abajo"
@app.get("/")
def inicio():
    return {"mensaje": "¡Hola desde la API de TRAMA!"}

class Orden(str, Enum):
    recientes = "recientes"
    precio_asc = "precio_asc"
    precio_desc = "precio_desc"
    nombre = "nombre"

@app.get("/categorias", response_model=list[CategoriaOut])
def listar_categorias(db: Session = Depends(get_db)):
    return db.scalars(select(Categoria).order_by(Categoria.nombre)).all()

@app.get("/productos", response_model=ProductosPagina)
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
    # 1. Armar la consulta base y sumarle solo los filtros que vinieron
    consulta = select(Producto).where(Producto.activo == True)

    if categoria:
        consulta = consulta.join(Producto.categoria).where(Categoria.slug == categoria)
    if q:
        consulta = consulta.where(Producto.nombre.ilike(f"%{q}%"))
    if precio_min is not None:
        consulta = consulta.where(Producto.precio >= precio_min)
    if precio_max is not None:
        consulta = consulta.where(Producto.precio <= precio_max)

    # 2. Contar cuántos productos cumplen los filtros (antes de paginar)
    total = db.scalar(select(func.count()).select_from(consulta.subquery()))

    # 3. Ordenar y quedarse solo con la página pedida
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


@app.get("/productos/{producto_id}", response_model=ProductoDetalleOut)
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

"---------------------------------------------------------------------------"
"Este archivo es el punto de entrada de la API de TRAMA. "
"Se encarga de crear la aplicación utilizando FastAPI y definir las rutas (endpoints) "
"mediante las cuales otros sistemas, como un frontend, pueden solicitar información. "

"  * Primero, app = FastAPI(title='TRAMA API') crea la aplicación y establece su nombre. "
"  * Después, se define la ruta principal /, que responde a las solicitudes GET con un mensaje de bienvenida. "
"  * También se importan los modelos, esquemas y herramientas necesarias para consultar la base de datos, además de get_db, que proporciona una sesión para realizar esas consultas."

"A continuación, se definen dos endpoints para consultar productos."
"  * El primero, /productos, obtiene todos los productos que están activos, carga también su categoría, los ordena por ID y devuelve una lista utilizando el esquema ProductoOut"
"  * El segundo, /productos/{producto_id}, permite buscar un producto específico mediante su identificador; además de sus datos, obtiene su categoría y sus variantes."
"  * Si el producto no existe o está inactivo, devuelve un error HTTP 404 con el mensaje 'Producto no encontrado'."

"En definitiva, este archivo conecta FastAPI con SQLAlchemy para que la API pueda recibir solicitudes, consultar la base de datos y devolver información de los productos en un formato definido."

"Conceptos importantes: "
"  -> @app.get() define una ruta que responde a solicitudes GET; "
"  -> Depends(get_db) permite obtener una sesión de base de datos; "
"  -> select() construye una consulta; "
"  -> where() establece condiciones de búsqueda; "
"  -> selectinload() permite cargar relaciones asociadas; y response_model indica el esquema que FastAPI utilizará para validar y estructurar la respuesta."
"---------------------------------------------------------------------------"
