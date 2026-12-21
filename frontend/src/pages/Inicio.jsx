import { useEffect, useState } from "react";
import { Link } from "react-router";

import { obtenerCategorias, obtenerProductos } from "../api/productos";
import { IconoCambio, IconoCamion, IconoEscudo, IconoRemera, IconoTarjeta } from "../components/Iconos";
import TarjetaProducto from "../components/TarjetaProducto";
import { ENVIO_GRATIS_DESDE } from "../utils/envio";
import { formatearPrecio } from "../utils/formato";
import "./Inicio.css";

const BENEFICIOS = [
  { Icono: IconoCamion, titulo: "Envío gratis", texto: `En compras desde ${formatearPrecio(ENVIO_GRATIS_DESDE)}` },
  { Icono: IconoTarjeta, titulo: "Pagá con Mercado Pago", texto: "Hasta 6 cuotas sin interés" },
  { Icono: IconoCambio, titulo: "Cambios gratis", texto: "Tenés 30 días para cambiar" },
  { Icono: IconoEscudo, titulo: "Compra segura", texto: "Tus datos siempre protegidos" },
];

function Inicio() {
  const [novedades, setNovedades] = useState([]);
  const [economicos, setEconomicos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      obtenerProductos({ orden: "recientes", por_pagina: 4 }),
      obtenerProductos({ orden: "precio_asc", por_pagina: 4 }),
      obtenerCategorias(),
    ])
      .then(([recientes, baratos, listaCategorias]) => {
        setNovedades(recientes.items);
        setEconomicos(baratos.items);
        setCategorias(listaCategorias);
      })
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  return (
    <div className="inicio">
      <section className="hero">
        <div className="hero-texto">
          <span className="etiqueta hero-etiqueta">Nueva temporada</span>
          <h1>Ropa simple para todos los días</h1>
          <p>Prendas cómodas, de buena calidad y fáciles de combinar. Comprá online y recibilo en tu casa.</p>
          <div className="hero-acciones">
            <Link to="/tienda" className="btn btn-primario">Ver tienda</Link>
            <Link to="/tienda?orden=precio_asc" className="btn btn-secundario">Menor precio</Link>
          </div>
        </div>
        <div className="hero-imagen">
          <IconoRemera tamano={150} />
        </div>
      </section>

      <section className="beneficios" aria-label="Beneficios">
        {BENEFICIOS.map(({ Icono, titulo, texto }) => (
          <div key={titulo} className="beneficio">
            <span className="beneficio-icono"><Icono /></span>
            <div>
              <strong>{titulo}</strong>
              <p className="texto-suave">{texto}</p>
            </div>
          </div>
        ))}
      </section>

      {cargando && <p className="texto-suave">Cargando productos…</p>}
      {error && <p className="mensaje-error">No se pudieron cargar los productos: {error}</p>}

      {!cargando && !error && (
        <>
          <section className="seccion">
            <div className="seccion-encabezado">
              <h2>Comprá por categoría</h2>
              <Link to="/tienda" className="seccion-enlace">Ver todas</Link>
            </div>
            <div className="categorias">
              {categorias.map((categoria) => (
                <Link key={categoria.id} to={`/tienda?categoria=${categoria.slug}`} className="categoria">
                  <span className="categoria-circulo"><IconoRemera tamano={44} /></span>
                  {categoria.nombre}
                </Link>
              ))}
            </div>
          </section>

          <SeccionProductos titulo="Novedades" productos={novedades} enlace="/tienda" />

          <section className="promo">
            <div>
              <span className="promo-etiqueta">OFERTA ESPECIAL</span>
              <h2>Hasta 30% OFF en prendas seleccionadas</h2>
              <p>Pagando con Mercado Pago, en hasta 6 cuotas sin interés.</p>
            </div>
            <Link to="/tienda" className="btn promo-boton">Ver ofertas</Link>
          </section>

          <SeccionProductos
            titulo="Para todos los bolsillos"
            productos={economicos}
            enlace="/tienda?orden=precio_asc"
          />
        </>
      )}
    </div>
  );
}

function SeccionProductos({ titulo, productos, enlace }) {
  return (
    <section className="seccion">
      <div className="seccion-encabezado">
        <h2>{titulo}</h2>
        <Link to={enlace} className="seccion-enlace">Ver todos</Link>
      </div>
      <div className="grilla-productos">
        {productos.map((producto) => (
          <TarjetaProducto key={producto.id} producto={producto} />
        ))}
      </div>
    </section>
  );
}

export default Inicio;