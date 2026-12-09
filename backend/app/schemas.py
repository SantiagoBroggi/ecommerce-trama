"Este archivo describe cómo le mostramos el dato al frontend"

from pydantic import BaseModel, ConfigDict, EmailStr, Field

class CategoriaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    slug: str

class VarianteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    talle: str
    color: str
    stock: int

class ProductoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    descripcion: str | None
    precio: float
    precio_anterior: float | None
    imagen_url: str | None
    categoria: CategoriaOut

class ProductoDetalleOut(ProductoOut):
    variantes: list[VarianteOut]

class ProductosPagina(BaseModel):
    items: list[ProductoOut]
    total: int
    pagina: int
    por_pagina: int
    paginas: int

class UsuarioCrear(BaseModel):
    nombre: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UsuarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    email: EmailStr
    es_admin: bool

class Token(BaseModel):
    access_token: str
    token_type: str