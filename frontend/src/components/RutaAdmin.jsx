import { Navigate, useLocation } from "react-router";

import { useSesion } from "../context/SesionContext";

function RutaAdmin({ children }) {
  const { usuario, cargando } = useSesion();
  const location = useLocation();

  if (cargando) return <p className="texto-suave">Cargando…</p>;
  if (!usuario) return <Navigate to="/login" state={{ desde: location.pathname }} replace />;
  if (!usuario.es_admin) return <Navigate to="/" replace />;

  return children;
}

export default RutaAdmin;