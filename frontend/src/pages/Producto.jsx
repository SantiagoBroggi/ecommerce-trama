import { useParams } from "react-router";

function Producto() {
  const { id } = useParams();

  return <h1>Producto número {id}</h1>;
}

export default Producto;