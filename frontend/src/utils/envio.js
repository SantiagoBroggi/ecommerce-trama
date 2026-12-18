// Valores de referencia para mostrar en pantalla.
// El costo real lo calcula el backend al crear el pedido.
export const ENVIO_GRATIS_DESDE = 80000;
export const COSTO_ENVIO = 5999;

export function calcularEnvio(subtotal) {
  return subtotal >= ENVIO_GRATIS_DESDE ? 0 : COSTO_ENVIO;
}