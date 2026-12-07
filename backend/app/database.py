from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import settings

engine = create_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# engine -> es la conexión a PostgreSQL. Se crea una sola vez, al arrancar la API.
# SessionLocal -> es una "fabrica" de sesiones. Una sesión es una conversación con la base: abrís una, hacés consultas y la cerrás.
# Base -> es la clase de la que van a heredar todos los modelos.
# get_db() -> abre una sesión para cada pedido que llega a la API y la cierra al terminar, incluso si hubo un error (para eso sirve el finally).
# yield -> "presta" la sesión al endpoint mientras la usa.

"---------------------------------------------------------------------------"
"Este archivo se encarga de configurar la conexión con la base de datos y administrar las sesiones"
"que utilizará la aplicación para interactuar con ella: "

"Primero, mediante create_engine(settings.database_url), SQLAlchemy crea el motor de conexión utilizando la "
"dirección almacenada en config.py. Luego, SessionLocal = sessionmaker(bind=engine) configura"
"un generadaro de sesiones que permitirá realizar operaciones sobre la base de datos, como consultar, insertar,"
"modificar o eliminar registros. "

"Además, se define la clase Base, que hereda de DeclarativeBase y funciona como base para los modelos"
"del proyecto, permitiendo que SQLAlchemy reconozca las clases que representan las tablas de la base de datos."

"Por último, se define la función get_db(), cuya responsabilidad es proporcionar una sesión de base de datos cuando "
"otro componente de la aplicación la necesite:"
""
"Primero crea una sesión medainte SessionLocal(), después utiliza yield db para ponerla a disposición"
"del componente que la solicita y, finalmente, ejecuta db.close() para cerrar la sesión cuando termina de usarse."
"El bloque try/finally garantiza que la sesión se cierre incluso si ocurre algún error durante su utilización."
"Esta función resulta especialmente útil en FastAPI, ya que permite proporcionar sesiones de base de datos a los distintos"
"endpoints de la API sin tener uqe crear y cerrar manualmente una sesión en cada uno."
"---------------------------------------------------------------------------"


