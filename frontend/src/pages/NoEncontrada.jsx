import { Link } from "react-router";

function NoEncontrada() {
  return (
    <div>
      <h1>Página no encontrada</h1>
      <p className="texto-suave">La dirección que buscás no existe.</p>
      <Link to="/" className="btn btn-primario">Volver al inicio</Link>
    </div>
  );
}

export default NoEncontrada;