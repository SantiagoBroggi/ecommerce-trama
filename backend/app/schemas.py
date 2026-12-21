"Este archivo describe cómo le mostramos el dato al frontend"

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator
from datetime import datetime
from decimal import Decimal
from typing import Literal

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

class VerificacionPago(BaseModel):
    pago_id: str = Field(pattern=r"^\d{1,20}$")

# ----- Administración de productos -----

class ProductoAdminCrear(BaseModel):
    categoria_id: int
    nombre: str = Field(min_length=2, max_length=150)
    descripcion: str | None = Field(default=None, max_length=2000)
    precio: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    precio_anterior: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    imagen_url: str | None = Field(default=None, max_length=500)
    activo: bool = True

    @model_validator(mode="after")
    def revisar_precio_anterior(self):
        if self.precio_anterior is not None and self.precio_anterior <= self.precio:
            raise ValueError("El precio anterior tiene que ser mayor que el precio actual")
        return self

class ProductoAdminEditar(BaseModel):
    categoria_id: int | None = None
    nombre: str | None = Field(default=None, min_length=2, max_length=150)
    descripcion: str | None = Field(default=None, max_length=2000)
    precio: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    precio_anterior: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    imagen_url: str | None = Field(default=None, max_length=500)
    activo: bool | None = None

class ProductoAdminOut(ProductoDetalleOut):
    activo: bool

# ----- Administración de variantes -----

class VarianteAdminCrear(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    talle: str = Field(min_length=1, max_length=10)
    color: str = Field(min_length=2, max_length=30)
    stock: int = Field(default=0, ge=0, le=100_000)

    @field_validator("talle")
    @classmethod
    def talle_en_mayusculas(cls, valor):
        return valor.upper()

    @field_validator("color")
    @classmethod
    def color_con_mayuscula_inicial(cls, valor):
        return valor.capitalize() if valor is not None else valor

class VarianteAdminEditar(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    talle: str | None = Field(default=None, min_length=1, max_length=10)
    color: str | None = Field(default=None, min_length=2, max_length=30)
    stock: int | None = Field(default=None, ge=0, le=100_000)

    @field_validator("talle")
    @classmethod
    def talle_en_mayusculas(cls, valor):
        return valor.upper() if valor is not None else valor

    @field_validator("color")
    @classmethod
    def color_con_mayuscula_inicial(cls, valor):
        return valor.capitalize() if valor is not None else valor

class AjusteStock(BaseModel):
    cantidad: int = Field(ge=-100_000, le=100_000)

    @field_validator("cantidad")
    @classmethod
    def distinta_de_cero(cls, valor):
        if valor == 0:
            raise ValueError("La cantidad no puede ser 0")
        return valor


# ----- Administración de pedidos -----

EstadoPedido = Literal["pendiente", "pagado", "enviado", "cancelado"]

class UsuarioResumenOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    email: str

class PedidoAdminOut(PedidoOut):
    usuario: UsuarioResumenOut
    mp_order_id: str | None
    mp_payment_id: str | None

class CambioEstadoPedido(BaseModel):
    desde: EstadoPedido
    hasta: Literal["enviado", "cancelado"]

