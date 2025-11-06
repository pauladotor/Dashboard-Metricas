// Configuración
// Usar la configuración inyectada en window.API_CONFIG si está disponible.
const API_BASE = (window.API_CONFIG && window.API_CONFIG.baseUrl) || 'http://localhost:5000/api';
let autoRefreshInterval = null;

// Configuración de auto-refresh
const AUTO_REFRESH_ENABLED = true;
const AUTO_REFRESH_INTERVAL = 300000; // 5 minutos

// Estado global
const state = {
    lastUpdate: null,
    isLoading: false,
    errors: []
};

// Utilidades
function updateTimestamp() {
    const now = new Date();
    state.lastUpdate = now;
    const element = document.getElementById('lastUpdate');
    if (element) {
        element.textContent = now.toLocaleTimeString('es-CO');
    }
}

function showLoading(containerId) {
    const container = document.getElementById(containerId);
    if (container) {
        container.innerHTML = '<div class="loading">⏳ Cargando datos...</div>';
    }
}

function showError(containerId, message) {
    const container = document.getElementById(containerId);
    if (container) {
        container.innerHTML = `<div class="error">❌ ${message}</div>`;
    }
    state.errors.push({ container: containerId, message, timestamp: new Date() });
}

// API Calls con manejo de errores mejorado
async function fetchAPI(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error(`Error fetching ${endpoint}:`, error);
        throw error;
    }
}

// Cargar datos de criptomonedas
async function loadCryptoData() {
    showLoading('cryptoContent');
    
    try {
        const data = await fetchAPI('/crypto');
        
        let html = '';
        for (const [coin, info] of Object.entries(data)) {
            const change = info.usd_24h_change || 0;
            const changeClass = change >= 0 ? 'positive' : 'negative';
            const changeSymbol = change >= 0 ? '▲' : '▼';
            const marketCap = info.usd_market_cap 
                ? `<div style="font-size: 0.8rem; color: #666;">Cap: $${(info.usd_market_cap / 1e9).toFixed(2)}B</div>`
                : '';

            html += `
                <div class="crypto-item">
                    <div>
                        <div class="crypto-name">${coin}</div>
                        <div class="crypto-price">$${info.usd.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
                        ${marketCap}
                    </div>
                    <div class="crypto-change ${changeClass}">
                        ${changeSymbol} ${Math.abs(change).toFixed(2)}%
                    </div>
                </div>
            `;
        }

        document.getElementById('cryptoContent').innerHTML = html;
        updateTimestamp();
    } catch (error) {
        showError('cryptoContent', 'No se pudieron cargar los datos de criptomonedas. Verifica que el backend esté ejecutándose.');
    }
}

// Cargar datos del clima
async function loadWeatherData() {
    const city = document.getElementById('cityInput').value.trim() || 'Bucaramanga';
    showLoading('weatherContent');
    
    try {
        const data = await fetchAPI(`/weather/${encodeURIComponent(city)}`);

        if (data.error) {
            throw new Error(data.error);
        }

        const iconUrl = `https://openweathermap.org/img/wn/${data.icon}@2x.png`;

        document.getElementById('weatherContent').innerHTML = `
            <div class="weather-info">
                <h3>${data.city}, ${data.country || ''}</h3>
                <img src="${iconUrl}" alt="${data.description}" style="width: 100px; height: 100px;">
                <div class="weather-temp">${Math.round(data.temperature)}°C</div>
                <div class="weather-desc">${data.description}</div>
                <div class="weather-details">
                    <div class="weather-detail">
                        <div class="weather-detail-label">Sensación térmica</div>
                        <div class="weather-detail-value">${Math.round(data.feels_like)}°C</div>
                    </div>
                    <div class="weather-detail">
                        <div class="weather-detail-label">Humedad</div>
                        <div class="weather-detail-value">${data.humidity}%</div>
                    </div>
                    <div class="weather-detail">
                        <div class="weather-detail-label">Presión</div>
                        <div class="weather-detail-value">${data.pressure} hPa</div>
                    </div>
                    <div class="weather-detail">
                        <div class="weather-detail-label">Viento</div>
                        <div class="weather-detail-value">${data.wind_speed} m/s</div>
                    </div>
                </div>
            </div>
        `;
        updateTimestamp();
    } catch (error) {
        // Mostrar mensaje detallado si el backend lo devuelve
        const msg = error && error.message ? error.message : 'No se pudo cargar el clima. Verifica la ciudad y tu API key de OpenWeatherMap.';
        showError('weatherContent', msg);
    }
}

// Cargar datos de NASA
async function loadNasaData() {
    showLoading('nasaContent');
    
    try {
        const data = await fetchAPI('/nasa/apod');

        const mediaElement = data.media_type === 'video'
            ? `<iframe src="${data.url}" class="nasa-image" frameborder="0" allowfullscreen></iframe>`
            : `<img src="${data.url}" alt="${data.title}" class="nasa-image" loading="lazy">`;

        document.getElementById('nasaContent').innerHTML = `
            ${mediaElement}
            <div class="nasa-title">${data.title}</div>
            <div style="font-size: 0.85rem; color: #999; margin-bottom: 10px;">${data.date}</div>
            <div class="nasa-description">${data.explanation}</div>
        `;
        updateTimestamp();
    } catch (error) {
        showError('nasaContent', 'No se pudo cargar la imagen de NASA. El servicio podría estar temporalmente no disponible.');
    }
}

// Cargar pronóstico y preparar datos para el gráfico de clima
async function loadWeatherForecastChart(days = 5) {
    const city = document.getElementById('cityInput').value.trim() || 'Bucaramanga';
    try {
        const data = await fetchAPI(`/weather/${encodeURIComponent(city)}/forecast?days=${days}`);
        if (data.error) throw new Error(data.error);
        // data is an array of { datetime, temperature, description, icon }
        // Pasar al renderer
        if (window.loadWeatherChart) {
            window.loadWeatherChart(data);
        }
    } catch (error) {
        console.error('Error loading weather forecast:', error);
    }
}

// Cargar datos de fotos de Marte y preparar conteo por cámara
async function loadNasaPhotosChart() {
    const solInput = document.getElementById('marsSol');
    const sol = solInput ? Number(solInput.value || 1000) : 1000;
    // Try a list of cameras; tolerate per-camera failures (404 or network) and treat as zero
    const cameras = ['FHAZ','RHAZ','MAST','NAVCAM','PANCAM','CHEMCAM'];
    try {
        const counts = {};
        let anyPositive = false;
        for (const cam of cameras) {
            try {
                const res = await fetchAPI(`/nasa/mars?sol=${sol}&camera=${cam}`);
                const n = (res && res.photos) ? res.photos.length : 0;
                counts[cam] = n;
                if (n > 0) anyPositive = true;
            } catch (perr) {
                // Log and continue; set count to 0
                console.warn(`NASA mars photos request failed for camera=${cam}:`, perr.message || perr);
                counts[cam] = 0;
            }
        }

        // If no camera returned any photos, show a user-friendly message near the mars chart
        const marsContainer = document.getElementById('nasaChart')?.parentElement;
        if (!anyPositive) {
            if (marsContainer) {
                marsContainer.innerHTML = '<div class="error">No se encontraron fotos para el Sol seleccionado o el servicio de NASA Mars Photos no está disponible.</div>';
            }
            return;
        }

        if (window.loadNasaChart) {
            window.loadNasaChart(counts);
        }
    } catch (error) {
        console.error('Error loading NASA mars photos (unexpected):', error);
        const marsContainer = document.getElementById('nasaChart')?.parentElement;
        if (marsContainer) marsContainer.innerHTML = '<div class="error">Error al cargar fotos de Marte. Revisa la consola para más detalles.</div>';
    }
}

// Cargar APODs de los últimos N días y pasar al renderer
async function loadNasaApodRangeChart() {
    const daysInput = document.getElementById('apodDays');
    const days = daysInput ? Number(daysInput.value || 7) : 7;
    try {
        const data = await fetchAPI(`/nasa/apod_range?days=${days}`);
        if (data.error) throw new Error(data.error);
        if (Array.isArray(data) && data.length === 0) {
            // Fallback: obtener el APOD más reciente y mostrarlo si la API historical devuelve vacío
            try {
                const latest = await fetchAPI('/nasa/apod');
                const single = [{ date: latest.date || new Date().toISOString().slice(0,10), media_type: latest.media_type, title: latest.title, url: latest.url }];
                if (window.loadNasaApodChart) window.loadNasaApodChart(single);
            } catch (e) {
                console.error('Fallback APOD fetch failed:', e);
            }
        } else {
            if (window.loadNasaApodChart) {
                window.loadNasaApodChart(data);
            }
        }
    } catch (error) {
        console.error('Error loading APOD range:', error);
    }
}

// Inicializar auto-refresh
function initAutoRefresh() {
    if (AUTO_REFRESH_ENABLED && !autoRefreshInterval) {
        autoRefreshInterval = setInterval(() => {
            console.log('Auto-refresh triggered');
            loadCryptoData();
            loadWeatherData();
        }, AUTO_REFRESH_INTERVAL);
        
        console.log(`Auto-refresh habilitado (cada ${AUTO_REFRESH_INTERVAL / 1000 / 60} minutos)`);
    }
}

function stopAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
        console.log('Auto-refresh detenido');
    }
}

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    console.log('Dashboard inicializado');
    
    // Cargar todos los datos
    loadCryptoData();
    loadWeatherData();
    loadNasaData();
    loadCryptoHistory();
    // Cargar gráficos adicionales
    loadWeatherForecastChart();
    // Cargar APOD timeline (fallback to latest if historical data not available)
    loadNasaApodRangeChart();
    
    // Event listeners
    const cityInput = document.getElementById('cityInput');
    if (cityInput) {
        cityInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                loadWeatherData();
            }
        });
    }
    
    // Iniciar auto-refresh
    initAutoRefresh();
    
    // Manejar visibilidad de la página
    document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
            stopAutoRefresh();
        } else {
            initAutoRefresh();
            // Refrescar datos al volver a la página
            loadCryptoData();
            loadWeatherData();
        }
    });
});

// Exportar funciones para uso global
window.loadCryptoData = loadCryptoData;
window.loadWeatherData = loadWeatherData;
window.loadNasaData = loadNasaData;
window.loadCryptoHistory = loadCryptoHistory;