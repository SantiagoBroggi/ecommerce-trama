from datetime import datetime
from decimal import Decimal

from sqlalchemy import DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

class Categoria(Base):
    __tablename__ = "categorias"

    id: Mapped[int] = mapped_column(primary_key = True)
    nombre: Mapped[str] = mapped_column(String(50))
    slug: Mapped[str] = mapped_column(String(50))

    productos: Mapped[list["Producto"]] = relationship(back_populates="categoria")

class Producto(Base):
    __tablename__ = "productos"

    id: Mapped[int] = mapped_column(primary_key = True)
    categoria_id: Mapped[int] = mapped_column(ForeignKey("categorias.id"))
    nombre: Mapped[str] = mapped_column(String(150))
    descripcion: Mapped[str | None] = mapped_column(Text)
    precio: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    precio_anterior: Mapped[Decimal | None] = mapped_column(Numeric(12, 2))
    imagen_url: Mapped[str | None] = mapped_column(String(500))
    activo: Mapped[bool]
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    categoria: Mapped["Categoria"] = relationship(back_populates="productos")
    variantes: Mapped[list["Variante"]] = relationship(back_populates="producto")

class Variante(Base):
    __tablename__ = "variantes"

    id: Mapped[int] = mapped_column(primary_key=True)
    producto_id: Mapped[int] = mapped_column(ForeignKey("productos.id"))
    talle: Mapped[str] = mapped_column(String(10))
    color: Mapped[str] = mapped_column(String(30))
    stock: Mapped[int]

    producto: Mapped["Producto"] = relationship(back_populates="variantes")

"-----------------------------------------------------------------------------------------"

"El código de este archivo es muy importante porque representa una parte fundamental de cualquier sistema comercial: la administración de categorías, productos y variantes."
""
""
"¿Qué es SQLAlchemy?"  
" Es una biblioteca de Python que permite trabajar con bases de datos. Normalmente, para comunicarnos con una base de datos relacional, usamos SQL (ej: SELECT * FROM productos)."
"Sin embargo, SQLAlchemy nos permite trabajar con una metodología diferente: representar las tablas de la base de datos mediante clases de Python."
"Por ejemplo: class Producto(Base):"
"                  __tablename__ = 'productos' "
"En lugar de escribir directamente una instrucción SQL para crear una tabla, definimos una clase que representa esa tabla (a esta metodología se la conoce como ORM: Object Relational Mapper)."
