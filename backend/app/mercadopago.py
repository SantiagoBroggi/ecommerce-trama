import uuid
from decimal import Decimal

import httpx

from app.config import settings
from app.models import Pedido

MP_API = "https://api.mercadopago.com"

# Un "espacio de nombres" fijo para generar claves de idempotencia
ESPACIO_CLAVES = uuid.UUID("6f1c2a5e-0b7d-4c1e-9a3f-2d8b7e4c5a10")


class ErrorMercadoPago(Exception):
    """No se pudo completar una operación con Mercado Pago."""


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