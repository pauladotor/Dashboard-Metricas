from flask import Flask, jsonify, request
from flask_cors import CORS
from datetime import datetime
import logging
from services.weather_service import WeatherService
from services.crypto_service import CryptoService
from services.nasa_service import NasaService

app = Flask(__name__)
CORS(app)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Inicializar servicios
weather_service = WeatherService()
crypto_service = CryptoService()
nasa_service = NasaService()

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        "status": "ok",
        "timestamp": datetime.now().isoformat(),
        "service": "Metrics Dashboard API"
    })

# === CRYPTO ENDPOINTS ===
@app.route('/api/crypto', methods=['GET'])
def get_crypto_prices():
    """Obtiene precios actuales de criptomonedas"""
    try:
        data = crypto_service.get_prices()
        return jsonify(data)
    except Exception as e:
        logger.error(f"Error in /api/crypto: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/crypto/history', methods=['GET'])
def get_crypto_history():
    """Obtiene histórico de precios"""
    try:
        coin = request.args.get('coin', 'bitcoin')
        days = int(request.args.get('days', 7))
        data = crypto_service.get_market_chart(coin, days)
        return jsonify(data)
    except Exception as e:
        logger.error(f"Error in /api/crypto/history: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/crypto/trending', methods=['GET'])
def get_crypto_trending():
    """Obtiene criptomonedas en tendencia"""
    try:
        data = crypto_service.get_trending()
        return jsonify(data)
    except Exception as e:
        logger.error(f"Error in /api/crypto/trending: {e}")
        return jsonify({"error": str(e)}), 500

# === WEATHER ENDPOINTS ===
@app.route('/api/weather/<city>', methods=['GET'])
def get_weather(city):
    """Obtiene clima actual de una ciudad"""
    try:
        data = weather_service.get_weather(city)
        return jsonify(data)
    except Exception as e:
        logger.error(f"Error in /api/weather/{city}: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/weather/<city>/forecast', methods=['GET'])
def get_weather_forecast(city):
    """Obtiene pronóstico extendido"""
    try:
        days = int(request.args.get('days', 5))
        data = weather_service.get_forecast(city, days)
        return jsonify(data)
    except Exception as e:
        logger.error(f"Error in /api/weather/{city}/forecast: {e}")
        return jsonify({"error": str(e)}), 500

# === NASA ENDPOINTS ===
@app.route('/api/nasa/apod', methods=['GET'])
def get_nasa_apod():
    """Obtiene la imagen astronómica del día"""
    try:
        date = request.args.get('date')
        data = nasa_service.get_apod(date)
        return jsonify(data)
    except Exception as e:
        logger.error(f"Error in /api/nasa/apod: {e}")
        return jsonify({"error": str(e)}), 500


@app.route('/api/nasa/apod_range', methods=['GET'])
def get_nasa_apod_range():
    """Obtiene APODs para los últimos N días (por defecto 7). Devuelve una lista de objetos APOD."""
    try:
        days = int(request.args.get('days', 7))
        from datetime import date, timedelta

        results = []
        today = date.today()
        # We'll walk backwards and collect up to `days` successful APOD entries
        max_lookback = int(request.args.get('max_lookback', 30))
        collected = 0
        looked = 0
        d = today
        while collected < days and looked < max_lookback:
            try:
                apod = nasa_service.get_apod(d.isoformat())
                if isinstance(apod, dict) and apod.get('media_type'):
                    results.append({
                        'date': apod.get('date', d.isoformat()),
                        'media_type': apod.get('media_type'),
                        'title': apod.get('title'),
                        'url': apod.get('url')
                    })
                    collected += 1
            except Exception as inner_e:
                logger.debug(f"APOD not available for {d.isoformat()}: {inner_e}")

            looked += 1
            d = d - timedelta(days=1)

        return jsonify(results)
    except Exception as e:
        logger.error(f"Error in /api/nasa/apod_range: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/nasa/mars', methods=['GET'])
def get_mars_photos():
    """Obtiene fotos del rover de Marte"""
    try:
        sol = int(request.args.get('sol', 1000))
        camera = request.args.get('camera', 'FHAZ')
        data = nasa_service.get_mars_photos(sol, camera)
        return jsonify(data)
    except Exception as e:
        logger.error(f"Error in /api/nasa/mars: {e}")
        return jsonify({"error": str(e)}), 500

# === METRICS ENDPOINT ===
@app.route('/api/metrics', methods=['GET'])
def get_all_metrics():
    """Obtiene todas las métricas de una vez"""
    try:
        metrics = {
            'crypto': crypto_service.get_prices(),
            'weather': weather_service.get_weather('Bucaramanga'),
            'nasa': nasa_service.get_apod(),
            'timestamp': datetime.now().isoformat()
        }
        return jsonify(metrics)
    except Exception as e:
        logger.error(f"Error in /api/metrics: {e}")
        return jsonify({"error": str(e)}), 500

@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Endpoint not found"}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({"error": "Internal server error"}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)