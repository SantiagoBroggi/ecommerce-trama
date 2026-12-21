import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { crearProducto, editarProducto, obtenerProductoAdmin } from "../../api/admin";
import { obtenerCategorias } from "../../api/productos";
import { IconoRemera } from "../../components/Iconos";
import { useSesion } from "../../context/SesionContext";
import "./ProductoForm.css";
import EditorVariantes from "./EditorVariantes";

const VACIO = {
  nombre: "",
  categoria_id: "",
  descripcion: "",
  precio: "",
  precio_anterior: "",
  imagen_url: "",
  activo: true,
};

// Del producto que manda la API → a los valores del formulario (todo es texto)
function aCampos(producto) {
  return {
    nombre: producto.nombre,
    categoria_id: String(producto.categoria.id),
    descripcion: producto.descripcion ?? "",
    precio: String(producto.precio),
    precio_anterior: producto.precio_anterior != null ? String(producto.precio_anterior) : "",
    imagen_url: producto.imagen_url ?? "",
    activo: producto.activo,
  };
}

// De los valores del formulario → a lo que espera la API
function aDatos(campos) {
  const textoONulo = (valor) => (valor.trim() === "" ? null : valor.trim());
  return {
    nombre: campos.nombre.trim(),
    categoria_id: Number(campos.categoria_id),
    descripcion: textoONulo(campos.descripcion),
    precio: Number(campos.precio),
    precio_anterior: campos.precio_anterior === "" ? null : Number(campos.precio_anterior),
    imagen_url: textoONulo(campos.imagen_url),
    activo: campos.activo,
  };
}

function ProductoForm() {
  const { id } = useParams();
  const esNuevo = id === undefined;
  const navigate = useNavigate();
  const { token } = useSesion();

  const [categorias, setCategorias] = useState([]);
  const [original, setOriginal] = useState(null);
  const [campos, setCampos] = useState(VACIO);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [imagenRota, setImagenRota] = useState(false);

  useEffect(() => {
    setCargando(true);
    const pedidos = [obtenerCategorias()];
    if (!esNuevo) pedidos.push(obtenerProductoAdmin(id, token));

    Promise.all(pedidos)
      .then(([listaCategorias, producto]) => {
        setCategorias(listaCategorias);
        setOriginal(producto ?? null);
        setCampos(producto ? aCampos(producto) : VACIO);
        setImagenRota(false);
      })
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, [id, esNuevo, token]);

  // Un solo manejador para todos los campos, gracias al atributo "name"
  function cambiar(evento) {
    const { name, value, type, checked } = evento.target;
    if (name === "imagen_url") setImagenRota(false);
    setCampos((actuales) => ({ ...actuales, [name]: type === "checkbox" ? checked : value }));
  }

  async function guardar(evento) {
    evento.preventDefault();
    setError("");
    setAviso("");

    const datos = aDatos(campos);
    let cambios = datos;

    if (!esNuevo) {
      // Al editar, mandamos solo los campos que cambiaron
      const anteriores = aDatos(aCampos(original));
      cambios = Object.fromEntries(
        Object.entries(datos).filter(([campo, valor]) => valor !== anteriores[campo])
      );
      if (Object.keys(cambios).length === 0) {
        setAviso("No hay cambios para guardar.");
        return;
      }
    }

    setGuardando(true);
    try {
      if (esNuevo) {
        const nuevo = await crearProducto(cambios, token);
        setAviso("Producto creado. Ahora agregale sus talles y colores.");
        navigate(`/admin/productos/${nuevo.id}`, { replace: true });
      } else {
        const actualizado = await editarProducto(id, cambios, token);
        setOriginal(actualizado);
        setCampos(aCampos(actualizado));
        setAviso("Cambios guardados.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) return <p className="texto-suave">Cargando…</p>;

  if (!esNuevo && !original) {
    return (
      <div>
        <p className="mensaje-error">{error || "No se encontró el producto"}</p>
        <Link to="/admin/productos" className="btn btn-secundario">Volver a productos</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="admin-cabecera">
        <h1 className="titulo-pagina">{esNuevo ? "Nuevo producto" : original.nombre}</h1>
        <Link to="/admin/productos" className="btn btn-secundario">← Volver</Link>
      </div>

      <form className="producto-form" onSubmit={guardar}>
        <div className="producto-form-campos">
          <label className="campo">
            Nombre
            <input name="nombre" value={campos.nombre} onChange={cambiar} required minLength={2} maxLength={150} />
          </label>

          <label className="campo">
            Categoría
            <select name="categoria_id" value={campos.categoria_id} onChange={cambiar} required>
              <option value="" disabled>Elegí una categoría</option>
              {categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>{categoria.nombre}</option>
              ))}
            </select>
          </label>

          <div className="campos-fila">
            <label className="campo">
              Precio
              <input name="precio" type="number" min="1" step="0.01" value={campos.precio} onChange={cambiar} required />
            </label>

            <label className="campo">
              Precio anterior
              <input name="precio_anterior" type="number" min="1" step="0.01" value={campos.precio_anterior} onChange={cambiar} />
              <span className="campo-ayuda">Solo si está en oferta. Tiene que ser mayor al precio.</span>
            </label>
          </div>

          <label className="campo">
            Descripción
            <textarea name="descripcion" rows={5} maxLength={2000} value={campos.descripcion} onChange={cambiar} />
          </label>

          <label className="campo">
            URL de la imagen
            <input name="imagen_url" type="url" maxLength={500} value={campos.imagen_url} onChange={cambiar} placeholder="https://…" />
            <span className="campo-ayuda">Por ahora, el link a una imagen ya publicada en internet.</span>
          </label>

          {error && <p className="mensaje-error" role="alert">{error}</p>}
          {aviso && <p className="mensaje-exito" role="status">{aviso}</p>}

          <div className="producto-form-acciones">
            <button type="submit" className="btn btn-primario" disabled={guardando}>
              {guardando ? "Guardando…" : esNuevo ? "Crear producto" : "Guardar cambios"}
            </button>
          </div>
        </div>

        <aside className="producto-form-lateral">
          <div className="producto-form-imagen">
            {campos.imagen_url && !imagenRota ? (
              <img src={campos.imagen_url} alt="Vista previa" onError={() => setImagenRota(true)} />
            ) : (
              <IconoRemera tamano={72} />
            )}
          </div>
          {imagenRota && (
            <p className="mensaje-error campo-ayuda" role="alert">
              No se pudo cargar la imagen. Revisá que el link sea de la imagen y no de la página donde aparece.
            </p>
          )}

          <label className="campo-check">
            <input name="activo" type="checkbox" checked={campos.activo} onChange={cambiar} />
            Visible en la tienda
          </label>
        </aside>
      </form>

      {!esNuevo && (
        <EditorVariantes
          key={original.id}
          productoId={original.id}
          variantesIniciales={original.variantes}
        />
      )}
    </div>
  );
}

export default ProductoForm;