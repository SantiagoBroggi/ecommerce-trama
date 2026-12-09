from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jwt.exceptions import InvalidTokenError
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Usuario

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def get_usuario_actual(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: Session = Depends(get_db),
) -> Usuario:
    error_credenciales = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudo validar la sesión",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        usuario_id = int(payload["sub"])
    except (InvalidTokenError, KeyError, ValueError):
        raise error_credenciales

    usuario = db.get(Usuario, usuario_id)
    if usuario is None:
        raise error_credenciales

    return usuario

UsuarioActual = Annotated[Usuario, Depends(get_usuario_actual)]

def get_admin(usuario: UsuarioActual) -> Usuario:
    if not usuario.es_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Necesitás permisos de administrador",
        )
    return usuario 

AdminActual = Annotated[Usuario, Depends(get_admin)]

