import { formatearPrecio } from "./utils/formato";

function App() {
  return (
    <main className="contenedor" style={{ padding: "48px 24px" }}>
      <span className="etiqueta">Nueva temporada</span>

      <h1 style={{ fontSize: 48, margin: "16px 0" }}>
        Ropa simple para todos los días
      </h1>

      <p className="texto-suave">
        Prendas cómodas, de buena calidad y fáciles de combinar.
      </p>

      <div style={{ display: "flex", gap: 12, margin: "24px 0" }}>
        <button className="btn btn-primario">Ver tienda</button>
        <button className="btn btn-secundario">Ver ofertas</button>
      </div>

      <p>
        Buzo Oversize: <span className="precio">{formatearPrecio(35999)}</span>
      </p>
    </main>
  );
}

export default App;