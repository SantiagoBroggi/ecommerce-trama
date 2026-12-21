import { Route, Routes } from "react-router";

import Footer from "./components/Footer";
import Header from "./components/Header";
import Carrito from "./pages/Carrito";
import Inicio from "./pages/Inicio";
import Login from "./pages/Login";
import NoEncontrada from "./pages/NoEncontrada";
import Producto from "./pages/Producto";
import Tienda from "./pages/Tienda";
import Favoritos from "./pages/Favoritos";
import Checkout from "./pages/Checkout";
import ResultadoPago from "./pages/ResultadoPago";
import MisPedidos from "./pages/MisPedidos";
import RutaAdmin from "./components/RutaAdmin";
import AdminInicio from "./pages/admin/AdminInicio";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminPedidos from "./pages/admin/AdminPedidos";
import AdminProductos from "./pages/admin/AdminProductos";
import ProductoForm from "./pages/admin/ProductoForm";

function App() {
  return (
    <>
      <Header />

      <main className="contenedor pagina">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/tienda" element={<Tienda />} />
          <Route path="/producto/:id" element={<Producto />} />
          <Route path="/carrito" element={<Carrito />} />
          <Route path="/login" element={<Login />} />
          <Route path="/favoritos" element={<Favoritos />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/pago/resultado" element={<ResultadoPago />} />
          <Route path="/pedidos" element={<MisPedidos />} />

          <Route path="/admin" element={<RutaAdmin><AdminLayout /></RutaAdmin>}>
            <Route index element={<AdminInicio />} />
            <Route path="productos" element={<AdminProductos />} />
            <Route path="productos/nuevo" element={<ProductoForm />} />
            <Route path="productos/:id" element={<ProductoForm />} />
            <Route path="pedidos" element={<AdminPedidos />} />
          </Route>

          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </main>

      <Footer />
    </>
  );
}

export default App;