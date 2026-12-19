import { Link, NavLink, Outlet } from "react-router";

import "./AdminLayout.css";

function AdminLayout() {
  return (
    <div className="admin">
      <aside className="admin-menu">
        <span className="admin-menu-titulo">Panel</span>
        <NavLink to="/admin" end>Resumen</NavLink>
        <NavLink to="/admin/productos">Productos</NavLink>
        <NavLink to="/admin/pedidos">Pedidos</NavLink>
        <Link to="/" className="admin-menu-volver">← Volver a la tienda</Link>
      </aside>

      <section className="admin-contenido">
        <Outlet />
      </section>
    </div>
  );
}

export default AdminLayout;