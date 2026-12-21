import { useState } from "react";

import { IconoRemera } from "./Iconos";

// Muestra la foto del producto. Si no tiene, o si no carga, muestra el ícono.
function ImagenProducto({ src, alt, tamanoIcono = 72 }) {
  const [srcRota, setSrcRota] = useState(null);

  if (!src || src === srcRota) return <IconoRemera tamano={tamanoIcono} />;

  return <img src={src} alt={alt} onError={() => setSrcRota(src)} />;
}

export default ImagenProducto;