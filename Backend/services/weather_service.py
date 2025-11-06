import requests
import logging
import time
from config import Config

logger = logging.getLogger(__name__)

class WeatherService:
    def __init__(self):
        self.api_key = Config.OPENWEATHER_API_KEY
        self.base_url = Config.WEATHER_API
        # cache: {'key': (timestamp, value)}
        self._cache = {}
        self._ttl = Config.CACHE_TIMEOUT
    
    def get_weather(self, city):
        """Obtiene datos del clima para una ciudad"""
        cache_key = f"weather:{city.lower()}"
        now = time.time()
        if cache_key in self._cache:
            ts, val = self._cache[cache_key]
            if now - ts < self._ttl:
                return val
        try:
            url = f"{self.base_url}/weather"
            params = {
                'q': city,
                'appid': self.api_key,
                'units': 'metric',
                'lang': 'es'
            }
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            # guardar en cache
            self._cache[cache_key] = (time.time(), {
                'city': data['name'],
                'country': data['sys']['country'],
                'temperature': data['main']['temp'],
                'feels_like': data['main']['feels_like'],
                'temp_min': data['main']['temp_min'],
                'temp_max': data['main']['temp_max'],
                'humidity': data['main']['humidity'],
                'pressure': data['main']['pressure'],
                'description': data['weather'][0]['description'],
                'icon': data['weather'][0]['icon'],
                'wind_speed': data['wind']['speed'],
                'clouds': data['clouds']['all']
            })
            return self._cache[cache_key][1]
        except requests.exceptions.RequestException as e:
            # Manejo más claro para 401 (API key inválida)
            status = None
            try:
                status = e.response.status_code if hasattr(e, 'response') and e.response is not None else None
            except Exception:
                status = None

            if status == 401:
                logger.error(f"OpenWeather unauthorized (401) for city={city}")
                raise Exception("Clave API de OpenWeather no autorizada (401). Verifica OPENWEATHER_API_KEY")

            logger.error(f"Error fetching weather data: {e}")
            raise Exception(f"Error al obtener datos del clima: {str(e)}")
    
    def get_forecast(self, city, days=5):
        """Obtiene pronóstico extendido"""
        cache_key = f"forecast:{city.lower()}:{days}"
        now = time.time()
        if cache_key in self._cache:
            ts, val = self._cache[cache_key]
            if now - ts < self._ttl:
                return val
        try:
            url = f"{self.base_url}/forecast"
            params = {
                'q': city,
                'appid': self.api_key,
                'units': 'metric',
                'lang': 'es',
                'cnt': days * 8  # 8 mediciones por día (cada 3 horas)
            }
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            forecast = []
            for item in data['list']:
                forecast.append({
                    'datetime': item['dt_txt'],
                    'temperature': item['main']['temp'],
                    'description': item['weather'][0]['description'],
                    'icon': item['weather'][0]['icon']
                })
            # guardar cache
            self._cache[cache_key] = (time.time(), forecast)
            return forecast
        except requests.exceptions.RequestException as e:
            logger.error(f"Error fetching forecast: {e}")
            raise Exception(f"Error al obtener pronóstico: {str(e)}")