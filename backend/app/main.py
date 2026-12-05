from fastapi import Depends, FastAPI, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload 

from app.database import get_db
from app.models import Producto
from app.schemas import ProductoDetalleOut, ProductoOut

# app = FastAPI(...) -> crea la aplicación. Todo lo demás se cuelga de ella.
app = FastAPI(title="TRAMA API")

# @app.get("/") -> es un decorador: le dice a FastAPI "cuando alguien haga un pedido GET a la dirección /, ejecutá la función de abajo"
@app.get("/")
def inicio():
    return {"mensaje": "¡Hola desde la API de TRAMA!"}

@app.get("/productos", response_model=list[ProductoOut])
def listar_productos(db: Session = Depends(get_db)):
    consulta = (
        select(Producto)
        .where(Producto.activo == True)
        .options(selectinload(Producto.categoria))
        .order_by(Producto.id)
    )
    return db.scalars(consulta).all()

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

