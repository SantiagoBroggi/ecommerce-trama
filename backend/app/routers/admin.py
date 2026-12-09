from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_admin
from app.models import Usuario
from app.schemas import UsuarioOut

router = APIRouter(
    prefix="/admin",
    tags=["Administración"],
    dependencies=[Depends(get_admin)],
)


@router.get("/usuarios", response_model=list[UsuarioOut])
def listar_usuarios(db: Session = Depends(get_db)):
    return db.scalars(select(Usuario).order_by(Usuario.id)).all()