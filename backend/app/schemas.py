"Este archivo describe cómo le mostramos el dato al frontend"

from pydantic import BaseModel, ConfigDict, EmailStr, Field
from datetime import datetime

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

# ----- Pedidos: lo que entra -----

class ItemPedidoCrear(BaseModel):
    variante_id: int
    cantidad: int = Field(ge=1, le=20)


class PedidoCrear(BaseModel):
    items: list[ItemPedidoCrear] = Field(min_length=1, max_length=50)
    direccion_envio: str = Field(min_length=5, max_length=255)


# ----- Pedidos: lo que sale -----

class ProductoResumenOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str


class VarianteDetalleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    talle: str
    color: str
    producto: ProductoResumenOut


class PedidoItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    cantidad: int
    precio_unitario: float
    variante: VarianteDetalleOut


class PedidoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    estado: str
    total: float
    costo_envio: float
    direccion_envio: str
    creado_en: datetime
    items: list[PedidoItemOut]    

class PagoOut(BaseModel):
    checkout_url: str