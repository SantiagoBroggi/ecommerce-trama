from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import UsuarioActual
from app.models import Favorito, Producto
from app.schemas import ProductoOut

router = APIRouter(prefix="/favoritos", tags=["Favoritos"])


@router.get("", response_model=list[ProductoOut])
def listar_favoritos(usuario: UsuarioActual, db: Session = Depends(get_db)):
    consulta = (
        select(Producto)
        .join(Favorito, Favorito.producto_id == Producto.id)
        .where(Favorito.usuario_id == usuario.id, Producto.activo == True)
        .options(selectinload(Producto.categoria))
        .order_by(Favorito.creado_en.desc())
    )
    return db.scalars(consulta).all()


@router.post("/{producto_id}", status_code=status.HTTP_204_NO_CONTENT)
def agregar_favorito(producto_id: int, usuario: UsuarioActual, db: Session = Depends(get_db)):
    producto = db.get(Producto, producto_id)
    if producto is None or not producto.activo:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    if db.get(Favorito, (usuario.id, producto_id)) is None:
        db.add(Favorito(usuario_id=usuario.id, producto_id=producto_id))
        db.commit()


@router.delete("/{producto_id}", status_code=status.HTTP_204_NO_CONTENT)
def quitar_favorito(producto_id: int, usuario: UsuarioActual, db: Session = Depends(get_db)):
    favorito = db.get(Favorito, (usuario.id, producto_id))
    if favorito is not None:
        db.delete(favorito)
        db.commit()