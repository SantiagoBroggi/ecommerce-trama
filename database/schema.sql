-- Esquema de la base de datos de TRAMA
-- psql -U postgres -d ecommerce -f database/schema.sql

SET client_encoding = 'UTF8';

-- Borra las tablas si ya existen, para poder ejecutar este archivo
-- las veces que quiera y empezar de cero. IMPORTANTE: si ya hay datos, se perderán.

DROP TABLE IF EXISTS favoritos, pedido_items, pedidos, variantes, productos, categorias, usuarios;

CREATE TABLE usuarios(
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre          VARCHAR(100) NOT NULL,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    es_admin        BOOLEAN NOT NULL DEFAULT FALSE,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW()

);

CREATE TABLE categorias(
    id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, 
    nombre    VARCHAR(50) NOT NULL UNIQUE,
    slug      VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE productos(
    id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    categoria_id     INTEGER NOT NULL REFERENCES categorias(id),
    nombre           VARCHAR(150) NOT NULL,
    descripcion      TEXT,
    precio           NUMERIC(12,2) NOT NULL CHECK (precio > 0),
    precio_anterior  NUMERIC(12,2),
    imagen_url       VARCHAR(500),
    activo           BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_precio_anterior
        CHECK (precio_anterior IS NULL OR precio_anterior > precio)
);

CREATE TABLE variantes(
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    producto_id     INTEGER NOT NULL REFERENCES productos(id),
    talle           VARCHAR(10) NOT NULL,
    color           VARCHAR(50) NOT NULL,
    stock           INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    UNIQUE (producto_id, talle, color)
);

CREATE TABLE pedidos(
    id                 INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id         INTEGER NOT NULL REFERENCES usuarios(id),
    estado             VARCHAR(20) NOT NULL DEFAULT 'pendiente'
                       CHECK (estado IN ('pendiente', 'pagado', 'enviado', 'cancelado')),
    total              NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
    costo_envio     NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (costo_envio >= 0),
    direccion_envio    VARCHAR(255) NOT NULL,
    mp_payment_id      VARCHAR(50),
    mp_order_id     VARCHAR(50)   UNIQUE,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT NOW() 
);

CREATE TABLE pedido_items(
    id                 INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pedido_id          INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    variante_id        INTEGER NOT NULL REFERENCES variantes(id),
    cantidad           INTEGER NOT NULL CHECK (cantidad > 0),
    precio_unitario    NUMERIC(12,2) NOT NULL CHECK (precio_unitario > 0)
);

CREATE TABLE favoritos(
    usuario_id    INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    producto_id   INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    creado_en     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (usuario_id, producto_id)
);

-- índices para que las búsquedas por clave foránea sean rápidas
CREATE INDEX idx_productos_categoria ON productos(categoria_id);
CREATE INDEX idx_pedidos_usuario ON pedidos(usuario_id);
CREATE INDEX idx_pedido_items_pedido ON pedido_items(pedido_id);

-- ¿Qué significa cada cosa?
-- 
-- GENERATED ALWAYS AS IDENTITY: PostgreSQL asigna solo el id(1, 2, 3, ...) cada vez que 
-- se interta una fila.

-- TIMESTAMPTZ con DEFAULT NOW(): guarda fecha y hora con zona horaria (si no se le pasa un valor,
-- usa el momento actual).

-- REFERENCES: crea una clave foránea.

--       RELACION                             ¿Qué pasa si se borra el "padre"?                                                      ¿Por qué?
-- producto -> categoria              No te deja borrar la categoría si tiene productos.                              Para no dejar productos huérfanos.
-- variante -> producto               ON DELETE CASCADE: borra también sus variantes.                                 Una variante no tiene sentido sin su producto.
-- item -> variante                   No permite borrar una variante que ya se vendió                                 Protege el historial de pedidos.
-- favorito -> usuario o producto     CASCADE: si se borra el usuario o el producto, se borran sus favoritos.         Si se borra uno de los 2, el favorito deja de tener sentido.

-- Un producto que ya se vendió no se puede borrar. Para sacarlo de la tienda se lo marca activo = FALSE y queda oculto -> Borrado lógico

-- CHECK son reglas que la base de datos hace cumplir siempre: el stock no puede ser negativo,
-- el precio anterior tiene que ser mayor que el actual y el estado solo puede tomar esos 4 valores

-- UNIQUE (producto_id, talle, color): impide cargar dos veces la misma combinación del mismo producto.

-- Índices: PostgreSQL no crea índices automáticamente para las claves foráneas. 
-- Sin estos, consultas como "productos de la categoria Buzos" o "pedidos de este usuario"
-- recorrerían la table entera (con 15 productos no se notaría pero con 10 mil sí).