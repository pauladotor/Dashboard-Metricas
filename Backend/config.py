import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    """Configuración de la aplicación"""
    
    # API Keys
    OPENWEATHER_API_KEY = os.getenv('OPENWEATHER_API_KEY', None)
    NASA_API_KEY = os.getenv('NASA_API_KEY', None)
    CRYPTO_API_KEY = os.getenv('CRYPTO_API_KEY', None)
    
    # URLs de APIs
    CRYPTO_API = os.getenv('CRYPTO_API', 'https://api.coingecko.com/api/v3')
    WEATHER_API = os.getenv('WEATHER_API', 'https://api.openweathermap.org/data/2.5')
    NASA_API = os.getenv('NASA_API', 'https://api.nasa.gov')
    # Cómo enviar la clave a la API de NASA (por defecto parámetro 'api_key').
    # Valores permitidos: 'param' (default) o 'header' (Authorization: Bearer <token>)
    NASA_AUTH_METHOD = os.getenv('NASA_AUTH_METHOD', 'param')
    # Nombre del parámetro cuando se usa auth por parámetro
    NASA_API_PARAM_NAME = os.getenv('NASA_API_PARAM_NAME', 'api_key')
    # Timeout (seconds) for HTTP requests to external NASA API
    NASA_TIMEOUT = int(os.getenv('NASA_TIMEOUT', 10))
    
    # Configuración de cache
    CACHE_TIMEOUT = 300  # 5 minutos
    
    # Configuración de Flask
    DEBUG = os.getenv('FLASK_DEBUG', 'False') == 'True'
    PORT = int(os.getenv('PORT', 5000))
    HOST = os.getenv('HOST', '0.0.0.0')
    
    # CORS
    CORS_ORIGINS = os.getenv('CORS_ORIGINS', '*')