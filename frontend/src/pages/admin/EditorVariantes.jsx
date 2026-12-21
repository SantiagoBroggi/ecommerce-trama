import { useState } from "react";

import { ajustarStock, borrarVariante, crearVariante } from "../../api/admin";
import { IconoBasura } from "../../components/Iconos";
import { useSesion } from "../../context/SesionContext";
import "./EditorVariantes.css";

const ORDEN_TALLES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL", "U", "ÚNICO"];

// Ordena talles de ropa (S, M, L), números (38, 39, 40) y cualquier otro texto
function compararTalles(a, b) {
  const posicionA = ORDEN_TALLES.indexOf(a);
  const posicionB = ORDEN_TALLES.indexOf(b);
  if (posicionA !== -1 && posicionB !== -1) return posicionA - posicionB;

  const numeroA = Number(a);
  const numeroB = Number(b);
  if (!Number.isNaN(numeroA) && !Number.isNaN(numeroB)) return numeroA - numeroB;

  return a.localeCompare(b);
}

function ordenar(variantes) {
  return [...variantes].sort(
    (a, b) => a.color.localeCompare(b.color) || compararTalles(a.talle, b.talle)
  );
}

const NUEVA_VACIA = { talles: "", color: "", stock: "0" };

function EditorVariantes({ productoId, variantesIniciales }) {
  const { token } = useSesion();
  const [variantes, setVariantes] = useState(() => ordenar(variantesIniciales));
  const [ajustes, setAjustes] = useState({}); // { idDeVariante: "lo que se escribió" }
  const [ocupadoId, setOcupadoId] = useState(null);
  const [confirmandoId, setConfirmandoId] = useState(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const [nueva, setNueva] = useState(NUEVA_VACIA);
  const [creando, setCreando] = useState(false);

  function limpiarMensajes() {
    setError("");
    setAviso("");
  }

  function reemplazar(actualizada) {
    setVariantes((actuales) => actuales.map((v) => (v.id === actualizada.id ? actualizada : v)));
  }

  // ----- Ajustar stock -----
  async function aplicarAjuste(variante) {
    limpiarMensajes();
    const cantidad = Number(ajustes[variante.id]);
    if (!Number.isInteger(cantidad) || cantidad === 0) {
      setError("Escribí un número entero distinto de 0: positivo para sumar, negativo para restar.");
      return;
    }

    setOcupadoId(variante.id);
    try {
      const actualizada = await ajustarStock(variante.id, cantidad, token);
      reemplazar(actualizada);
      setAjustes((actuales) => ({ ...actuales, [variante.id]: "" }));
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupadoId(null);
    }
  }

  // ----- Borrar (en dos pasos) -----
  async function borrar(variante) {
    limpiarMensajes();
    setConfirmandoId(null);
    setOcupadoId(variante.id);
    try {
      await borrarVariante(variante.id, token);
      setVariantes((actuales) => actuales.filter((v) => v.id !== variante.id));
      setAviso(`Se borró la variante ${variante.talle} ${variante.color}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupadoId(null);
    }
  }

  // ----- Crear varias -----
  function cambiarNueva(evento) {
    const { name, value } = evento.target;
    setNueva((actual) => ({ ...actual, [name]: value }));
  }

  async function crear(evento) {
    evento.preventDefault();
    limpiarMensajes();

    // "s, M ,m, L" → ["S", "M", "L"]: sin espacios, en mayúscula y sin repetidos
    const talles = [
      ...new Set(
        nueva.talles.split(",").map((talle) => talle.trim().toUpperCase()).filter(Boolean)
      ),
    ];
    if (talles.length === 0) {
      setError("Escribí al menos un talle.");
      return;
    }

    setCreando(true);
    const resultados = await Promise.allSettled(
      talles.map((talle) =>
        crearVariante(productoId, { talle, color: nueva.color.trim(), stock: Number(nueva.stock) }, token)
      )
    );
    setCreando(false);

    const creadas = [];
    const fallidas = [];
    resultados.forEach((resultado, indice) => {
      if (resultado.status === "fulfilled") creadas.push(resultado.value);
      else fallidas.push(`${talles[indice]}: ${resultado.reason.message}`);
    });

    if (creadas.length > 0) {
      setVariantes((actuales) => ordenar([...actuales, ...creadas]));
      setAviso(creadas.length === 1 ? "Se creó 1 variante." : `Se crearon ${creadas.length} variantes.`);
      setNueva((actual) => ({ ...actual, talles: "" }));
    }
    if (fallidas.length > 0) setError(fallidas.join(" · "));
  }

  const total = variantes.reduce((suma, variante) => suma + variante.stock, 0);

  return (
    <section className="variantes">
      <div className="variantes-cabecera">
        <h2 className="admin-seccion-titulo">Talles, colores y stock</h2>
        <span className="texto-suave">
          {variantes.length} variantes · {total} unidades
        </span>
      </div>

      {error && <p className="mensaje-error" role="alert">{error}</p>}
      {aviso && <p className="mensaje-exito" role="status">{aviso}</p>}

      {variantes.length === 0 ? (
        <p className="texto-suave">
          Este producto todavía no tiene variantes, así que en la tienda figura como agotado.
        </p>
      ) : (
        <div className="admin-tabla-marco">
          <table className="admin-tabla">
            <thead>
              <tr>
                <th>Color</th>
                <th>Talle</th>
                <th>Stock</th>
                <th>Ajustar stock</th>
                <th aria-label="Borrar"></th>
              </tr>
            </thead>
            <tbody>
              {variantes.map((variante) => {
                const ocupada = ocupadoId === variante.id;
                const nombre = `${variante.talle} ${variante.color}`;

                return (
                  <tr key={variante.id}>
                    <td>{variante.color}</td>
                    <td>{variante.talle}</td>
                    <td>
                      {variante.stock === 0 ? (
                        <span className="admin-badge admin-badge-alerta">Agotado</span>
                      ) : (
                        variante.stock
                      )}
                    </td>
                    <td>
                      <form
                        className="variantes-ajuste"
                        onSubmit={(evento) => {
                          evento.preventDefault();
                          aplicarAjuste(variante);
                        }}
                      >
                        <input
                          type="number"
                          step="1"
                          placeholder="+10 o -2"
                          aria-label={`Ajustar stock de ${nombre}`}
                          value={ajustes[variante.id] ?? ""}
                          onChange={(evento) =>
                            setAjustes((actuales) => ({ ...actuales, [variante.id]: evento.target.value }))
                          }
                        />
                        <button type="submit" className="btn btn-secundario btn-chico" disabled={ocupada}>
                          Aplicar
                        </button>
                      </form>
                    </td>
                    <td>
                      {confirmandoId === variante.id ? (
                        <div className="admin-acciones">
                          <button type="button" className="btn btn-chico variantes-borrar" onClick={() => borrar(variante)}>
                            Sí, borrar
                          </button>
                          <button type="button" className="btn btn-secundario btn-chico" onClick={() => setConfirmandoId(null)}>
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secundario btn-chico"
                          onClick={() => setConfirmandoId(variante.id)}
                          disabled={ocupada}
                          aria-label={`Borrar ${nombre}`}
                        >
                          <IconoBasura tamano={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <form className="variantes-nueva" onSubmit={crear}>
        <h3>Agregar variantes</h3>
        <div className="variantes-nueva-campos">
          <label className="campo">
            Talles
            <input name="talles" value={nueva.talles} onChange={cambiarNueva} placeholder="S, M, L, XL" required />
            <span className="campo-ayuda">Separados por coma: se crea una variante por talle.</span>
          </label>
          <label className="campo">
            Color
            <input name="color" value={nueva.color} onChange={cambiarNueva} placeholder="Negro" required minLength={2} maxLength={30} />
          </label>
          <label className="campo">
            Stock inicial
            <input name="stock" type="number" min="0" max="100000" step="1" value={nueva.stock} onChange={cambiarNueva} required />
          </label>
        </div>
        <button type="submit" className="btn btn-primario" disabled={creando}>
          {creando ? "Creando…" : "Agregar"}
        </button>
      </form>
    </section>
  );
}

export default EditorVariantes;