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