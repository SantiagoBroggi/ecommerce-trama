import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";

import { useSesion } from "../context/SesionContext";
import "./Login.css";

function Login() {
  const { usuario, cargando, iniciar, registrarse, cerrarSesion } = useSesion();
  const navigate = useNavigate();
  const location = useLocation();
  const desde = location.state?.desde ?? "/";

  const [modo, setModo] = useState("ingresar");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (cargando) return <p className="texto-suave">Cargando…</p>;

  // Si ya hay sesión, mostramos los datos de la cuenta
  if (usuario) {
    return (
      <div className="cuenta">
        <h1>Hola, {usuario.nombre}</h1>
        <p className="texto-suave">{usuario.email}</p>
        <div className="cuenta-acciones">
          <Link to="/favoritos" className="btn btn-primario">Mis favoritos</Link>
          <Link to="/pedidos" className="btn btn-primario">Mis pedidos</Link>
          {usuario.es_admin && (
            <Link to="/admin" className="btn btn-primario">Panel de administración</Link>
          )}
          <button type="button" className="btn btn-secundario" onClick={cerrarSesion}>
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  }

  function cambiarModo(nuevoModo) {
    setModo(nuevoModo);
    setError("");
  }

  async function enviar(evento) {
    evento.preventDefault();
    setError("");
    setEnviando(true);

    try {
      if (modo === "ingresar") {
        await iniciar(email, password);
      } else {
        await registrarse({ nombre, email, password });
      }
      navigate(desde, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  const esRegistro = modo === "registro";
  let textoBoton = esRegistro ? "Crear cuenta" : "Ingresar";
  if (enviando) textoBoton = "Un momento…";

  return (
    <div className="login">
      <div className="login-tarjeta">
        <div className="login-pestanas" role="tablist">
          <button type="button" role="tab" aria-selected={!esRegistro} onClick={() => cambiarModo("ingresar")}>
            Ingresar
          </button>
          <button type="button" role="tab" aria-selected={esRegistro} onClick={() => cambiarModo("registro")}>
            Crear cuenta
          </button>
        </div>

        <form className="login-form" onSubmit={enviar}>
          {esRegistro && (
            <label>
              Nombre
              <input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                required
                minLength={2}
                autoComplete="name"
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>

          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={esRegistro ? 8 : undefined}
              autoComplete={esRegistro ? "new-password" : "current-password"}
            />
            {esRegistro && <span className="login-ayuda">Al menos 8 caracteres.</span>}
          </label>

          {error && <p className="mensaje-error" role="alert">{error}</p>}

          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {textoBoton}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;