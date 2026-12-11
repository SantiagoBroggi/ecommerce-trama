import { useState } from "react";

function App() {
  const [favorito, setFavorito] = useState(false);

  return (
    <main style={{ fontFamily: "sans-serif", padding: 40 }}>
      <h1>TRAMA</h1>
      <p>Ropa simple para todos los días</p>

      <button onClick={() => setFavorito(!favorito)}>
        {favorito ? "♥ En favoritos" : "♡ Agregar a favoritos"}
      </button>
    </main>
  );
}

export default App;