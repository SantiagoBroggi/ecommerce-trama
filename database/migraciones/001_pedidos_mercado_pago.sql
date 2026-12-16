-- Migración 001: datos de Mercado Pago y costo de envío en los pedidos
SET client_encoding = 'UTF8';

ALTER TABLE pedidos
    ADD COLUMN costo_envio NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (costo_envio >= 0),
    ADD COLUMN mp_order_id VARCHAR(50) UNIQUE;