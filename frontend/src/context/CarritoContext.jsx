import { createContext, useContext, useEffect, useState } from "react";

const CarritoContext = createContext(null);
const CLAVE = "trama-carrito";

function leerGuardado() {
  try {
    const texto = localStorage.getItem(CLAVE);
    return texto ? JSON.parse(texto) : [];
  } catch {
    return [];
  }
}

export function CarritoProvider({ children }) {
  const [items, setItems] = useState(leerGuardado);

  // Cada vez que cambia el carrito, se guarda en el navegador
  useEffect(() => {
    localStorage.setItem(CLAVE, JSON.stringify(items));
  }, [items]);

  function agregar(producto, variante, cantidad) {
    setItems((actuales) => {
      const existente = actuales.find((item) => item.varianteId === variante.id);

      if (existente) {
        return actuales.map((item) =>
          item.varianteId === variante.id
            ? { ...item, cantidad: Math.min(item.cantidad + cantidad, variante.stock), stock: variante.stock, imagenUrl: producto.imagen_url, }
            : item
        );
      }

      return [
        ...actuales,
        {
          varianteId: variante.id,
          productoId: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          imagenUrl: producto.imagen_url,
          talle: variante.talle,
          color: variante.color,
          stock: variante.stock,
          cantidad: Math.min(cantidad, variante.stock),
        },
      ];
    });
  }

  function cambiarCantidad(varianteId, cantidad) {
    setItems((actuales) =>
      actuales.map((item) =>
        item.varianteId === varianteId
          ? { ...item, cantidad: Math.max(1, Math.min(cantidad, item.stock)) }
          : item
      )
    );
  }

  function quitar(varianteId) {
    setItems((actuales) => actuales.filter((item) => item.varianteId !== varianteId));
  }

  function vaciar() {
    setItems([]);
  }

  const cantidadTotal = items.reduce((suma, item) => suma + item.cantidad, 0);
  const subtotal = items.reduce((suma, item) => suma + item.precio * item.cantidad, 0);

  return (
    <CarritoContext.Provider
      value={{ items, agregar, cambiarCantidad, quitar, vaciar, cantidadTotal, subtotal }}
    >
      {children}
    </CarritoContext.Provider>
  );
}

export function useCarrito() {
  const contexto = useContext(CarritoContext);
  if (!contexto) {
    throw new Error("useCarrito tiene que usarse dentro de CarritoProvider");
  }
  return contexto;
}