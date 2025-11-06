import requests
import logging
import time
from config import Config

logger = logging.getLogger(__name__)


class CryptoService:
    def __init__(self):
        self.base_url = Config.CRYPTO_API
        self.api_key = Config.CRYPTO_API_KEY
        # simple in-memory cache
        self._cache = {}
        self._ttl = Config.CACHE_TIMEOUT or 300
    
    def get_prices(self, coins=['bitcoin', 'ethereum', 'cardano', 'solana', 'ripple']):
        """Obtiene precios actuales de criptomonedas"""
        cache_key = f"prices:{','.join(coins)}"
        now = time.time()
        if cache_key in self._cache:
            ts, val = self._cache[cache_key]
            if now - ts < self._ttl:
                return val
        try:
            url = f"{self.base_url}/simple/price"
            params = {
                'ids': ','.join(coins),
                'vs_currencies': 'usd',
                'include_24hr_change': 'true',
                'include_market_cap': 'true',
                'include_24hr_vol': 'true'
            }
            headers = {}
            if self.api_key:
                # algunos proveedores aceptan X-API-KEY; CoinGecko no requiere clave
                headers['X-API-KEY'] = self.api_key

            response = requests.get(url, params=params, headers=headers, timeout=10)
            response.raise_for_status()
            result = response.json()
            self._cache[cache_key] = (time.time(), result)
            return result
        except requests.exceptions.RequestException as e:
            logger.error(f"Error fetching crypto prices: {e}")
            raise Exception(f"Error al obtener precios: {str(e)}")
    
    def get_market_chart(self, coin='bitcoin', days=7):
        """Obtiene histórico de precios"""
        cache_key = f"market_chart:{coin}:{days}"
        now = time.time()
        if cache_key in self._cache:
            ts, val = self._cache[cache_key]
            if now - ts < self._ttl:
                return val
        try:
            url = f"{self.base_url}/coins/{coin}/market_chart"
            params = {
                'vs_currency': 'usd',
                'days': days,
                'interval': 'daily' if days > 1 else 'hourly'
            }
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            result = response.json()
            self._cache[cache_key] = (time.time(), result)
            return result
        except requests.exceptions.RequestException as e:
            logger.error(f"Error fetching market chart: {e}")
            raise Exception(f"Error al obtener histórico: {str(e)}")
    
    def get_trending(self):
        """Obtiene criptomonedas en tendencia"""
        cache_key = "trending"
        now = time.time()
        if cache_key in self._cache:
            ts, val = self._cache[cache_key]
            if now - ts < self._ttl:
                return val
        try:
            url = f"{self.base_url}/search/trending"
            response = requests.get(url, timeout=10)
            response.raise_for_status()
            result = response.json()
            self._cache[cache_key] = (time.time(), result)
            return result
        except requests.exceptions.RequestException as e:
            logger.error(f"Error fetching trending: {e}")
            raise Exception(f"Error al obtener tendencias: {str(e)}")