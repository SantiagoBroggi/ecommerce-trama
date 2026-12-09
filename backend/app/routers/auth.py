from typing import Annotated 

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Usuario
from app.schemas import Token, UsuarioCrear, UsuarioOut
from app.security import crear_token, hashear_password, verificar_password
from app.dependencies import UsuarioActual 

router = APIRouter(prefix="/auth", tags=["Autenticación"])

@router.post("/registro", response_model=UsuarioOut, status_code=status.HTTP_201_CREATED)
def registrar(datos: UsuarioCrear, db: Session = Depends(get_db)):
    email = datos.email.lower()

    existe = db.scalar(select(Usuario).where(Usuario.email == email))
    if existe:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe una cuenta con ese mail",
        )

    usuario = Usuario(
        nombre=datos.nombre,
        email=email,
        password_hash=hashear_password(datos.password),
    )
    db.add(usuario)
    db.commit()
    db.refresh(usuario)

    return usuario 

@router.post("/login", response_model=Token)
def login(

    form: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: Session = Depends(get_db),
):
    usuario = db.scalar(select(Usuario).where(Usuario.email == form.username.lower()))

    if usuario is None or not verificar_password(form.password, usuario.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email o contraseña incorrectos",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return {"access_token": crear_token(usuario.id), "token_type": "bearer"}

@router.get("/yo", response_model=UsuarioOut)
def yo(usuario: UsuarioActual):
    return usuario