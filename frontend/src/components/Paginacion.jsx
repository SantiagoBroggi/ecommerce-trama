import "./Paginacion.css";

function Paginacion({ pagina, paginas, alCambiar }) {
  if (paginas <= 1) return null;

  const numeros = Array.from({ length: paginas }, (_, i) => i + 1);

  return (
    <nav className="paginacion" aria-label="Páginas">
      <button
        type="button"
        onClick={() => alCambiar(pagina - 1)}
        disabled={pagina === 1}
        aria-label="Página anterior"
      >
        ‹
      </button>

      {numeros.map((numero) => (
        <button
          key={numero}
          type="button"
          onClick={() => alCambiar(numero)}
          aria-current={numero === pagina ? "page" : undefined}
        >
          {numero}
        </button>
      ))}

      <button
        type="button"
        onClick={() => alCambiar(pagina + 1)}
        disabled={pagina === paginas}
        aria-label="Página siguiente"
      >
        ›
      </button>
    </nav>
  );
}

export default Paginacion;