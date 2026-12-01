-- =====================================================
-- Datos de prueba de TRAMA
-- Ejecutar DESPUÉS de schema.sql:
--   psql -U postgres -d ecommerce -f database/seed.sql
-- =====================================================

SET client_encoding = 'UTF8';

-- -----------------------------------------------------
-- Categorías
-- -----------------------------------------------------
INSERT INTO categorias (nombre, slug) VALUES
    ('Remeras',    'remeras'),
    ('Camisas',    'camisas'),
    ('Pantalones', 'pantalones'),
    ('Jeans',      'jeans'),
    ('Buzos',      'buzos'),
    ('Camperas',   'camperas'),
    ('Calzado',    'calzado'),
    ('Accesorios', 'accesorios');

-- -----------------------------------------------------
-- Productos
-- En lugar de buscar el id de cada categoría a mano,
-- armamos una "tabla temporal" con VALUES y la unimos
-- (JOIN) con categorias usando el slug.
-- -----------------------------------------------------
INSERT INTO productos (categoria_id, nombre, descripcion, precio, precio_anterior)
SELECT c.id, v.nombre, v.descripcion, v.precio, v.precio_anterior
FROM (VALUES
    ('remeras',    'Remera Esencial',       'Remera de algodón peinado, calce regular y cuello redondo.', 14999, 19999),
    ('remeras',    'Remera Rayada',         'Remera de algodón con rayas finas, ideal para el día a día.', 17999, NULL),
    ('remeras',    'Remera Manga Larga',    'Remera de manga larga en algodón suave, para media estación.', 19999, 24999),
    ('remeras',    'Remera Básica Pack x2', 'Dos remeras lisas de algodón en colores combinables.', 24999, 29999),
    ('remeras',    'Remera Estampada',      'Remera de algodón con estampa frontal.', 18999, NULL),
    ('camisas',    'Camisa de Lino',        'Camisa fresca de lino con botones de nácar.', 38999, NULL),
    ('pantalones', 'Pantalón Chino',        'Pantalón de gabardina elastizada, corte recto.', 36999, NULL),
    ('jeans',      'Jean Recto Clásico',    'Jean de denim rígido, tiro medio y corte recto.', 42999, NULL),
    ('buzos',      'Buzo Oversize',         'Buzo de algodón frizado con calce amplio y puños elásticos.', 35999, 44999),
    ('buzos',      'Buzo con Capucha',      'Buzo frizado con capucha, bolsillo canguro y cordones.', 39999, NULL),
    ('buzos',      'Buzo Cuello Redondo',   'Buzo liviano de algodón, cuello redondo.', 32999, NULL),
    ('buzos',      'Buzo Polar',            'Buzo de micropolar abrigado con media cremallera.', 29999, NULL),
    ('camperas',   'Campera de Jean',       'Campera de denim clásica con bolsillos al pecho.', 63999, 79999),
    ('calzado',    'Zapatillas Urbanas',    'Zapatillas de lona con suela de goma.', 59999, 74999),
    ('accesorios', 'Gorra Lisa',            'Gorra de gabardina con visera curva y regulador.', 9999, NULL)
) AS v(categoria_slug, nombre, descripcion, precio, precio_anterior)
JOIN categorias c ON c.slug = v.categoria_slug;

-- -----------------------------------------------------
-- Variantes (talle + color + stock)
-- CROSS JOIN combina cada producto con cada talle y cada
-- color. El stock es un número al azar entre 0 y 15, así
-- también tenemos combinaciones "sin stock" para probar.
-- -----------------------------------------------------

-- Ropa: talles S a XL, en tres colores
INSERT INTO variantes (producto_id, talle, color, stock)
SELECT p.id, t.talle, col.color, floor(random() * 16)::int
FROM productos p
JOIN categorias c ON c.id = p.categoria_id
CROSS JOIN (VALUES ('S'), ('M'), ('L'), ('XL')) AS t(talle)
CROSS JOIN (VALUES ('Negro'), ('Beige'), ('Verde oliva')) AS col(color)
WHERE c.slug IN ('remeras', 'camisas', 'pantalones', 'buzos', 'camperas');

-- Jeans: talles numéricos, en dos colores
INSERT INTO variantes (producto_id, talle, color, stock)
SELECT p.id, t.talle, col.color, floor(random() * 16)::int
FROM productos p
JOIN categorias c ON c.id = p.categoria_id
CROSS JOIN (VALUES ('38'), ('40'), ('42'), ('44'), ('46')) AS t(talle)
CROSS JOIN (VALUES ('Azul'), ('Negro')) AS col(color)
WHERE c.slug = 'jeans';

-- Calzado: números de calzado, en dos colores
INSERT INTO variantes (producto_id, talle, color, stock)
SELECT p.id, t.talle, col.color, floor(random() * 16)::int
FROM productos p
JOIN categorias c ON c.id = p.categoria_id
CROSS JOIN (VALUES ('39'), ('40'), ('41'), ('42'), ('43'), ('44')) AS t(talle)
CROSS JOIN (VALUES ('Blanco'), ('Negro')) AS col(color)
WHERE c.slug = 'calzado';

-- Accesorios: talle único
INSERT INTO variantes (producto_id, talle, color, stock)
SELECT p.id, 'Único', col.color, floor(random() * 16)::int
FROM productos p
JOIN categorias c ON c.id = p.categoria_id
CROSS JOIN (VALUES ('Negro'), ('Beige'), ('Verde oliva')) AS col(color)
WHERE c.slug = 'accesorios';

-- Los usuarios los vamos a crear desde la API en la Etapa 3,
-- porque sus contraseñas tienen que guardarse "hasheadas".
