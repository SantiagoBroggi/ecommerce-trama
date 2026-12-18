"Este archivo lee la configuración del .env"
"Gestiona la configuración del proyecto"

from pydantic_settings import BaseSettings, SettingsConfigDict
from decimal import Decimal

class Settings(BaseSettings):
    database_url: str
    secret_key: str 
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    mp_access_token: str
    frontend_url: str = "http://localhost:5173"
    
    envio_gratis_desde: Decimal = Decimal("80000")
    costo_envio: Decimal = Decimal("5999")

    model_config = SettingsConfigDict(env_file=".env")

    mp_webhook_secret: str

settings = Settings()

"Settings busca una variable llamada DATABASE_URL en el archivo .env"
"y la guarda en settings.database_url. Si falta, la API no arranca "
"y lo avisa. "

"No se escribe la contraseña directamente en el código, ya que el código se sube"
"a GitHub y el .env no: se lo excluye en el .gitignore."

"---------------------------------------------------------------------------"
"Este archivo se encarga de gestionar la configuración general del proyecto,"
"especialmente los datos necesarios para conectarse a la base de datos, para ello "
"utiliza pydantic-settings (biblioteca que permite obtener y validar configuraciones almacenadas en variables de entorno). "

"La clase Settings define qué configuraciones necesaita la aplicación; en este caso,"
"database_url, que contiene la dirección de conexión a la base de datos. Luego, mediante"
"SettingsConfigDict(env_file='.env') se indica que debe buscar esas configuraciones en "
"el archivo .env ubicado en el proyecto."

"Finalmente, settings = Settings() crea una instancia de la clase Settings, es decir,"
"carga las configuraciones y las deja disponibles para que otros archivos puedan usarlas."
"Por ejemplo, database.py puede importar settings para obtener la dirección de conexión "
"a la base de datos mediante settings.database_url, sin necesidad de escribir esa dirección"
"directamente en el código. De esta manera, centralizamos la configuración y evitamos exponer"
"datos sensibles dentro de los archivos Python"
"---------------------------------------------------------------------------"


