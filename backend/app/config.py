"Este archivo lee la configuración del .env"

from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    database_url: str

    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()

"Settings busca una variable llamada DATABASE_URL en el archivo .env"
"y la guarda en settings.database_url. Si falta, la API no arranca "
"y lo avisa. "

"No se escribe la contraseña directamente en el código, ya que el código se sube"
"a GitHub y el .env no: se lo excluye en el .gitignore."

