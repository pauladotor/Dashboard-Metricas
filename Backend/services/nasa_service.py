import requests
import logging
import time
from config import Config

logger = logging.getLogger(__name__)

class NasaService:
    def __init__(self):
        self.api_key = Config.NASA_API_KEY
        self.base_url = Config.NASA_API
        self._cache = {}
        self._ttl = Config.CACHE_TIMEOUT
    
    def get_apod(self, date=None):
        """Obtiene la imagen astronómica del día"""
        cache_key = f"apod:{date or 'today'}"
        now = time.time()
        if cache_key in self._cache:
            ts, val = self._cache[cache_key]
            if now - ts < self._ttl:
                return val
        # Retry loop with exponential backoff to tolerate transient network timeouts
        url = f"{self.base_url}/planetary/apod"
        params = {}
        headers = None
        if Config.NASA_AUTH_METHOD == 'header':
            headers = {'Authorization': f'Bearer {self.api_key}'}
        else:
            params[Config.NASA_API_PARAM_NAME] = self.api_key

        if date:
            params['date'] = date

        max_attempts = 3
        timeout = getattr(Config, 'NASA_TIMEOUT', 10)
        last_exc = None
        for attempt in range(1, max_attempts + 1):
            try:
                response = requests.get(url, params=params or None, headers=headers, timeout=timeout)
                response.raise_for_status()

                # Some archived/provider pages return HTML/text (not JSON) with a notice.
                ctype = response.headers.get('content-type', '')
                if 'application/json' in ctype:
                    result = response.json()
                else:
                    # Non-JSON response -> likely archived notice; prepare fallback
                    logger.warning(f"NASA APOD returned non-JSON content-type: {ctype}")
                    result = None

                # If result is missing required fields, treat as archived/unavailable
                if not result or not isinstance(result, dict) or not result.get('url'):
                    # Provide a friendly fallback object so frontend can display a placeholder
                    fallback = {
                        'archived': True,
                        'date': date or 'n/a',
                        'media_type': 'image',
                        'title': 'APOD no disponible (servicio archivado)',
                        'url': 'https://via.placeholder.com/1024x600.png?text=NASA+APOD+no+disponible',
                        'explanation': 'El servicio APOD de la NASA está archivado o no responde. Esta es una imagen de reemplazo.'
                    }
                    self._cache[cache_key] = (time.time(), fallback)
                    return fallback

                # Normal successful JSON response
                self._cache[cache_key] = (time.time(), result)
                return result
            except requests.exceptions.RequestException as e:
                last_exc = e
                logger.warning(f"Attempt {attempt}/{max_attempts} failed for NASA APOD: {e}")
                if attempt < max_attempts:
                    backoff = 2 ** (attempt - 1)
                    logger.info(f"Retrying after {backoff}s...")
                    time.sleep(backoff)
                else:
                    logger.error(f"All attempts failed for NASA APOD: {e}")
        # If we reach here, all attempts failed
        raise Exception(f"Error al obtener imagen de NASA: {str(last_exc)}")
    
    def get_mars_photos(self, sol=1000, camera='FHAZ'):
        """Obtiene fotos del rover de Marte"""
        cache_key = f"mars:{sol}:{camera}"
        now = time.time()
        if cache_key in self._cache:
            ts, val = self._cache[cache_key]
            if now - ts < self._ttl:
                return val
        # Retry loop for Mars photos
        url = f"{self.base_url}/mars-photos/api/v1/rovers/curiosity/photos"
        params = {'sol': sol, 'camera': camera}
        headers = None
        if Config.NASA_AUTH_METHOD == 'header':
            headers = {'Authorization': f'Bearer {self.api_key}'}
        else:
            params[Config.NASA_API_PARAM_NAME] = self.api_key

        max_attempts = 3
        timeout = getattr(Config, 'NASA_TIMEOUT', 10)
        last_exc = None
        for attempt in range(1, max_attempts + 1):
            try:
                response = requests.get(url, params=params or None, headers=headers, timeout=timeout)
                response.raise_for_status()
                result = response.json()
                self._cache[cache_key] = (time.time(), result)
                return result
            except requests.exceptions.RequestException as e:
                last_exc = e
                logger.warning(f"Attempt {attempt}/{max_attempts} failed for Mars photos (sol={sol},camera={camera}): {e}")
                if attempt < max_attempts:
                    backoff = 2 ** (attempt - 1)
                    logger.info(f"Retrying after {backoff}s...")
                    time.sleep(backoff)
                else:
                    logger.error(f"All attempts failed for Mars photos: {e}")
        raise Exception(f"Error al obtener fotos de Marte: {str(last_exc)}")