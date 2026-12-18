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
          <Route path="*" element={<NoEncontrada />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/pago/resultado" element={<ResultadoPago />} />
          <Route path="/pedidos" element={<MisPedidos />} />
        </Routes>
      </main>

      <Footer />
    </>
  );
}

export default App;