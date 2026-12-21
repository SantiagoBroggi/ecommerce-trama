SET client_encoding = 'UTF8';

-- 1. Ver si hay variantes que quedarían repetidas al normalizar.
--    Si esta consulta devuelve filas, hay que borrar o unir esas variantes antes.
SELECT producto_id,
       UPPER(TRIM(talle)) AS talle,
       UPPER(LEFT(TRIM(color), 1)) || LOWER(SUBSTRING(TRIM(color) FROM 2)) AS color,
       COUNT(*) AS cantidad
FROM variantes
GROUP BY 1, 2, 3
HAVING COUNT(*) > 1;

-- 2. Normalizar todo junto: talle en mayúscula, color con mayúscula inicial
BEGIN;

UPDATE variantes
SET talle = UPPER(TRIM(talle)),
    color = UPPER(LEFT(TRIM(color), 1)) || LOWER(SUBSTRING(TRIM(color) FROM 2));

COMMIT;