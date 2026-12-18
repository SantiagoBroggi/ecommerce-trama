from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import admin, auth, categorias, favoritos, pedidos, productos, webhooks

import logging
logging.basicConfig(level=logging.INFO, format="%(levelname)s  %(name)s: %(message)s")


app = FastAPI(title="TRAMA API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(categorias.router)
app.include_router(productos.router)
app.include_router(favoritos.router)
app.include_router(admin.router)
app.include_router(pedidos.router)
app.include_router(webhooks.router)


@app.get("/", tags=["Inicio"])
def inicio():
    return {"mensaje": "¡Hola desde la API de TRAMA!"}

"---------------------------------------------------------------------------"
"Este archivo es el punto de entrada de la API de TRAMA. "
"Se encarga de crear la aplicación utilizando FastAPI y definir las rutas (endpoints) "
"mediante las cuales otros sistemas, como un frontend, pueden solicitar información. "

"  * Primero, app = FastAPI(title='TRAMA API') crea la aplicación y establece su nombre. "
"  * Después, se define la ruta principal /, que responde a las solicitudes GET con un mensaje de bienvenida. "
"  * También se importan los modelos, esquemas y herramientas necesarias para consultar la base de datos, además de get_db, que proporciona una sesión para realizar esas consultas."

"A continuación, se definen dos endpoints para consultar productos."
"  * El primero, /productos, obtiene todos los productos que están activos, carga también su categoría, los ordena por ID y devuelve una lista utilizando el esquema ProductoOut"
"  * El segundo, /productos/{producto_id}, permite buscar un producto específico mediante su identificador; además de sus datos, obtiene su categoría y sus variantes."
"  * Si el producto no existe o está inactivo, devuelve un error HTTP 404 con el mensaje 'Producto no encontrado'."

"En definitiva, este archivo conecta FastAPI con SQLAlchemy para que la API pueda recibir solicitudes, consultar la base de datos y devolver información de los productos en un formato definido."

"Conceptos importantes: "
"  -> @app.get() define una ruta que responde a solicitudes GET; "
"  -> Depends(get_db) permite obtener una sesión de base de datos; "
"  -> select() construye una consulta; "
"  -> where() establece condiciones de búsqueda; "
"  -> selectinload() permite cargar relaciones asociadas; y response_model indica el esquema que FastAPI utilizará para validar y estructurar la respuesta."
"---------------------------------------------------------------------------"
