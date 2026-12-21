from datetime import datetime
from decimal import Decimal

from sqlalchemy import DateTime, ForeignKey, Numeric, String, Text, func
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
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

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

class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    es_admin: Mapped[bool] = mapped_column(default=False)
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

class Favorito(Base):
    __tablename__ = "favoritos"

    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), primary_key=True)
    producto_id: Mapped[int] = mapped_column(ForeignKey("productos.id"), primary_key=True)
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

class Pedido(Base):
    __tablename__ = "pedidos"

    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    estado: Mapped[str] = mapped_column(String(20), default="pendiente")
    total: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    costo_envio: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0"))
    direccion_envio: Mapped[str] = mapped_column(String(255))
    mp_order_id: Mapped[str | None] = mapped_column(String(50), unique=True)
    mp_payment_id: Mapped[str | None] = mapped_column(String(50))
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    items: Mapped[list["PedidoItem"]] = relationship(
        back_populates="pedido", cascade="all, delete-orphan"
    )

    usuario: Mapped["Usuario"] = relationship()


class PedidoItem(Base):
    __tablename__ = "pedido_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    pedido_id: Mapped[int] = mapped_column(ForeignKey("pedidos.id"))
    variante_id: Mapped[int] = mapped_column(ForeignKey("variantes.id"))
    cantidad: Mapped[int]
    precio_unitario: Mapped[Decimal] = mapped_column(Numeric(12, 2))

    pedido: Mapped["Pedido"] = relationship(back_populates="items")
    variante: Mapped["Variante"] = relationship()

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


"---------------------------------------------------------------------------"
"Este archivo se encarga de definir los modelos de datos de la aplicación, es decir, las clases que representan las tablas de nuestra base de datos. "
"Utilizando SQLAlchemy, se crean tres modelos: Categoria, Producto y Variante, que corresponden a las tablas categorias, productos y variantes"
"Cada modelo define sus columnas, sus tipos de datos y sus claves primarias y foráneas. Por ejemplo: "
"  * Producto contiene información como el nombre, la descripción, el precio y el estado del producto"
"  * Variante almacena sus talles, colores y cantidades disponibles en stock."

"Además, el archivo establece las relaciones entre los modelos mediante relationship() y back_populates. "
"Esto permite que una categoría pueda acceder a todos sus productos, que un producto pueda acceder a su categoría y a sus variantes, y que una variante pueda acceder al producto al que pertenece."

"En definitiva, este archivo define cómo se organiza y relaciona la información que almacena nuestro ecommerce en la base de datos, "
"sirviendo como estructura sobre la cual SQLAlchemy realizará las consultas y operaciones correspondientes."
""
"Conceptos importantes "
"  Base: clase base de la que heredan los modelos. "
"  mapped_column(): define las columnas de las tablas."
"  Mapped: indica el tipo de dato de cada atributo."
"  primary_key: establece una clave primaria (PK)."
"  ForeignKey: establece una clave foránea (FK)."
"  relationship(): permite relacionar los modelos entre sí."
"  back_populates: conecta ambos lados de una relación."
"---------------------------------------------------------------------------"