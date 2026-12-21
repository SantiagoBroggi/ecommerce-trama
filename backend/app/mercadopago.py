import uuid
from decimal import Decimal

import httpx

from app.config import settings
from app.models import Pedido

import hashlib
import hmac

MP_API = "https://api.mercadopago.com"

# Un "espacio de nombres" fijo para generar claves de idempotencia
ESPACIO_CLAVES = uuid.UUID("6f1c2a5e-0b7d-4c1e-9a3f-2d8b7e4c5a10")


class ErrorMercadoPago(Exception):
    """No se pudo completar una operación con Mercado Pago."""

class RecursoNoEncontrado(ErrorMercadoPago):
    """Mercado Pago respondió 404: la order o el pago no existen."""

def _dinero(valor: Decimal) -> str:
    return f"{valor:.2f}"


def crear_order(pedido: Pedido) -> dict:
    items = [
        {
            "title": f"{item.variante.producto.nombre} - talle {item.variante.talle}, {item.variante.color}",
            "unit_price": _dinero(item.precio_unitario),
            "quantity": item.cantidad,
        }
        for item in pedido.items
    ]
    if pedido.costo_envio > 0:
        items.append({"title": "Envío", "unit_price": _dinero(pedido.costo_envio), "quantity": 1})

    url_resultado = f"{settings.frontend_url}/pago/resultado"
    urls = {
        "success_url": url_resultado,
        "failure_url": url_resultado,
        "pending_url": url_resultado,
    }
    if settings.frontend_url.startswith("https://"):
        urls["auto_return"] = "approved"

    cuerpo = {
        "type": "online",
        "processing_mode": "manual",
        "total_amount": _dinero(pedido.total),
        "external_reference": str(pedido.id),
        "items": items,
        "config": {"online": urls},
    }

    clave = uuid.uuid5(ESPACIO_CLAVES, f"pedido-{pedido.id}")

    try:
        respuesta = httpx.post(
            f"{MP_API}/v1/orders",
            headers={
                "Authorization": f"Bearer {settings.mp_access_token}",
                "X-Idempotency-Key": str(clave),
            },
            json=cuerpo,
            timeout=15,
        )
    except httpx.HTTPError as error:
        raise ErrorMercadoPago("No hubo respuesta de Mercado Pago") from error

    if respuesta.status_code not in (200, 201):
        raise ErrorMercadoPago(f"Mercado Pago respondió {respuesta.status_code}: {respuesta.text[:300]}")

    return respuesta.json()

def _consultar(ruta: str) -> dict:
    try:
        respuesta = httpx.get(
            f"{MP_API}{ruta}",
            headers={"Authorization": f"Bearer {settings.mp_access_token}"},
            timeout=15,
        )
    except httpx.HTTPError as error:
        raise ErrorMercadoPago("No hubo respuesta de Mercado Pago") from error

    if respuesta.status_code == 404:
        raise RecursoNoEncontrado(f"Mercado Pago no encontró {ruta}")
    
    if respuesta.status_code != 200:
        raise ErrorMercadoPago(f"Mercado Pago respondió {respuesta.status_code}: {respuesta.text[:300]}")

    return respuesta.json()


def obtener_order(order_id: str) -> dict:
    return _consultar(f"/v1/orders/{order_id}")


def obtener_pago(pago_id: str) -> dict:
    return _consultar(f"/v1/payments/{pago_id}")

def firma_valida(x_signature: str | None, x_request_id: str | None, data_id: str | None) -> bool:
    if not x_signature:
        return False

    # "ts=1742505638683,v1=ced36a..." -> {"ts": "1742505638683", "v1": "ced36a..."}
    partes = {}
    for parte in x_signature.split(","):
        if "=" in parte:
            clave, valor = parte.strip().split("=", 1)
            partes[clave] = valor

    ts = partes.get("ts")
    recibido = partes.get("v1")
    if not ts or not recibido:
        return False

    def calcular(id_para_manifest: str | None) -> str:
        manifest = ""
        if id_para_manifest:
            manifest += f"id:{id_para_manifest};"
        if x_request_id:
            manifest += f"request-id:{x_request_id};"
        manifest += f"ts:{ts};"
        return hmac.new(
            settings.mp_webhook_secret.encode(),
            manifest.encode(),
            hashlib.sha256,
        ).hexdigest()

    # La documentación pide el data.id en minúsculas, pero el simulador del panel
    # firma con el id tal como llega. Aceptamos las dos formas: ambas necesitan
    # el secreto, así que la seguridad es la misma.
    candidatos = {data_id, data_id.lower()} if data_id else {None}
    return any(hmac.compare_digest(calcular(c), recibido) for c in candidatos)

