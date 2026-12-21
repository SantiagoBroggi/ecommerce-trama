const ORDEN_TALLES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL", "U", "ÚNICO"];

// Ordena talles de ropa (S, M, L), números (38, 39, 40) y cualquier otro texto
export function compararTalles(a, b) {
  const posicionA = ORDEN_TALLES.indexOf(a);
  const posicionB = ORDEN_TALLES.indexOf(b);
  if (posicionA !== -1 && posicionB !== -1) return posicionA - posicionB;

  const numeroA = Number(a);
  const numeroB = Number(b);
  if (!Number.isNaN(numeroA) && !Number.isNaN(numeroB)) return numeroA - numeroB;

  return a.localeCompare(b);
}