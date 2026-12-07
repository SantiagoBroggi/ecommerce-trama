"Este archivo describe cómo le mostramos el dato al frontend"

from pydantic import BaseModel, ConfigDict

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
