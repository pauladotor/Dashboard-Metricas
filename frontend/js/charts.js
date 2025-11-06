let cryptoChart = null;
let chartColors = {
    primary: '#667eea',
    secondary: '#764ba2',
    success: '#10b981',
    danger: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6'
};

// Configuración global de Chart.js
Chart.defaults.font.family = "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif";
Chart.defaults.font.size = 12;
Chart.defaults.color = '#666';

// Asegurar API_BASE (compatibilidad): usar window.API_CONFIG si API_BASE no está definido
if (typeof API_BASE === 'undefined' && window.API_CONFIG && window.API_CONFIG.baseUrl) {
    window.API_BASE = window.API_CONFIG.baseUrl;
}

// Cargar histórico de Bitcoin
async function loadCryptoHistory() {
    const chartContainer = document.getElementById('cryptoChart');
    if (!chartContainer) return;

    try {
        const base = (typeof API_BASE !== 'undefined') ? API_BASE : (window.API_CONFIG ? window.API_CONFIG.baseUrl : null);
        if (!base) throw new Error('API base no configurada');

        const response = await fetch(`${base}/crypto/history?coin=bitcoin&days=7`);
        const data = await response.json();

        if (data.error) {
            throw new Error(data.error);
        }

        // Debug: mostrar parte de los datos recibidos
        console.debug('crypto history raw:', data);

        // Normalizar timestamps: algunas APIs devuelven segundos en vez de milisegundos
        function normalizeTs(v) {
            // v puede ser number (segundos o ms) o string
            const n = typeof v === 'string' ? Number(v) : v;
            if (Number.isNaN(n)) return n;
            // Si el valor parece estar en segundos (<= 1e11), multiplicar por 1000
            return n < 1e12 ? n * 1000 : n;
        }

        // Preparar datos para el gráfico
        const prices = data.prices.map(p => ({
            x: new Date(normalizeTs(p[0])),
            y: p[1]
        }));

        const volumes = data.total_volumes ? data.total_volumes.map(v => ({
            x: new Date(normalizeTs(v[0])),
            y: v[1]
        })) : [];

        // Destruir gráfico anterior si existe
        if (cryptoChart) {
            cryptoChart.destroy();
        }

        // Crear nuevo gráfico
        const ctx = chartContainer.getContext('2d');
        cryptoChart = new Chart(ctx, {
            type: 'line',
            data: {
                datasets: [{
                    label: 'Bitcoin (USD)',
                    data: prices,
                    borderColor: chartColors.primary,
                    backgroundColor: createGradient(ctx, chartColors.primary),
                    tension: 0.4,
                    fill: true,
                    pointRadius: 3,
                    pointHoverRadius: 6,
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            usePointStyle: true,
                            padding: 15
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        padding: 12,
                        cornerRadius: 8,
                        titleFont: {
                            size: 13,
                            weight: 'bold'
                        },
                        bodyFont: {
                            size: 12
                        },
                        callbacks: {
                            label: function(context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                label += '$' + context.parsed.y.toLocaleString('en-US', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2
                                });
                                return label;
                            },
                            title: function(context) {
                                const date = new Date(context[0].parsed.x);
                                return date.toLocaleDateString('es-CO', {
                                    weekday: 'short',
                                    month: 'short',
                                    day: 'numeric'
                                });
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'time',
                        time: {
                                unit: 'day',
                                displayFormats: {
                                    // Use date-fns tokens (dd = day of month)
                                    day: 'MMM dd'
                                }
                        },
                        grid: {
                            display: false
                        },
                        ticks: {
                            maxRotation: 0,
                            autoSkipPadding: 20
                        }
                    },
                    y: {
                        beginAtZero: false,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)',
                            drawBorder: false
                        },
                        ticks: {
                            callback: function(value) {
                                return '$' + value.toLocaleString('en-US', {
                                    notation: 'compact',
                                    compactDisplay: 'short'
                                });
                            },
                            padding: 10
                        }
                    }
                }
            }
        });

        console.log('Gráfico de Bitcoin cargado exitosamente');
    } catch (error) {
        console.error('Error loading crypto history:', error);
        const container = document.getElementById('cryptoChart')?.parentElement;
        if (container) {
            const msg = (error && error.message) ? error.message : 'No se pudo cargar el gráfico de Bitcoin';
            container.innerHTML = `<div class="error">❌ ${msg}</div>`;
        }
    }
}

// Crear gradiente para el gráfico
function createGradient(ctx, color) {
    const height = (ctx && ctx.canvas && ctx.canvas.height) ? ctx.canvas.height : 300;
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, color + '40'); // 25% opacity
    gradient.addColorStop(1, color + '00'); // 0% opacity
    return gradient;
}

// Función para crear gráfico de comparación de múltiples criptomonedas
async function loadMultiCryptoChart(coins = ['bitcoin', 'ethereum', 'cardano']) {
    const chartContainer = document.getElementById('multiCryptoChart');
    if (!chartContainer) return;

    try {
        const datasets = [];
        const colors = [chartColors.primary, chartColors.success, chartColors.warning];

        for (let i = 0; i < coins.length; i++) {
            const response = await fetch(`${API_BASE}/crypto/history?coin=${coins[i]}&days=7`);
            const data = await response.json();

            const prices = data.prices.map(p => ({
                x: new Date(p[0]),
                y: p[1]
            }));

            datasets.push({
                label: coins[i].charAt(0).toUpperCase() + coins[i].slice(1),
                data: prices,
                borderColor: colors[i],
                backgroundColor: colors[i] + '20',
                tension: 0.4,
                fill: false,
                borderWidth: 2,
                pointRadius: 0,
                pointHoverRadius: 4
            });
        }

        const ctx = chartContainer.getContext('2d');
        new Chart(ctx, {
            type: 'line',
            data: { datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    }
                },
                scales: {
                    x: {
                        type: 'time',
                        time: {
                            unit: 'day'
                        }
                    },
                    y: {
                        ticks: {
                            callback: function(value) {
                                return '$' + value.toLocaleString();
                            }
                        }
                    }
                }
            }
        });
    } catch (error) {
        console.error('Error loading multi-crypto chart:', error);
    }
}

// Exportar funciones
window.loadCryptoHistory = loadCryptoHistory;
window.loadMultiCryptoChart = loadMultiCryptoChart;

// Weather forecast chart
let weatherChart = null;
window.loadWeatherChart = function(forecastData) {
    try {
        const container = document.getElementById('weatherChart');
        if (!container) return;
        // Map forecastData: [{datetime, temperature}, ...]
        const points = forecastData.map(item => ({ x: new Date(item.datetime), y: item.temperature }));

        if (weatherChart) weatherChart.destroy();
        const ctx = container.getContext('2d');
        weatherChart = new Chart(ctx, {
            type: 'line',
            data: {
                datasets: [{
                    label: 'Temperatura (°C)',
                    data: points,
                    borderColor: chartColors.info,
                    backgroundColor: createGradient(ctx, chartColors.info),
                    tension: 0.3,
                    fill: true,
                    pointRadius: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { type: 'time', time: { unit: 'hour', displayFormats: { hour: 'HH:mm', day: 'MMM dd' } } },
                    y: { ticks: { callback: v => v + '°C' } }
                }
            }
        });
    } catch (e) {
        console.error('Error rendering weather chart:', e);
    }
};

// APOD timeline chart (media type per day)
let nasaApodChart = null;
window.loadNasaApodChart = function(items) {
    try {
        const container = document.getElementById('nasaApodChart');
        if (!container) return;

        const labels = items.map(it => it.date);
        // Map media_type to numeric and colors: image -> 1 (green), video -> 0 (orange), null -> gray
        const data = items.map(it => it.media_type === 'image' ? 1 : (it.media_type === 'video' ? 0 : null));
        const backgroundColor = items.map(it => it.media_type === 'image' ? chartColors.success : (it.media_type === 'video' ? chartColors.warning : '#cccccc'));

        if (nasaApodChart) nasaApodChart.destroy();
        const ctx = container.getContext('2d');
        nasaApodChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'APOD: image=1 video=0',
                    data: data.map(v => v === null ? 0 : v),
                    backgroundColor,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { ticks: { autoSkip: false } },
                    y: {
                        ticks: { stepSize: 1, callback: v => v === 1 ? 'image' : (v === 0 ? 'video' : '') },
                        min: 0,
                        max: 1
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const idx = context.dataIndex;
                                const item = items[idx] || {};
                                return `${item.date}: ${item.media_type || 'n/a'} - ${item.title || ''}`;
                            }
                        }
                    }
                }
            }
        });
    } catch (e) {
        console.error('Error rendering APOD chart:', e);
    }
    // Additionally render thumbnails/previews below the chart (if available)
    try {
        const thumbsContainer = document.getElementById('nasaApodThumbnails');
        if (thumbsContainer) {
            thumbsContainer.innerHTML = '';
            items.forEach(it => {
                if (it && it.url) {
                    const a = document.createElement('a');
                    a.href = it.url;
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    a.title = `${it.date} - ${it.title || ''}`;
                    a.style.display = 'inline-block';
                    a.style.width = '120px';
                    a.style.textDecoration = 'none';
                    a.style.color = '#333';

                    const img = document.createElement('img');
                    img.src = it.url;
                    img.alt = it.title || '';
                    img.style.width = '120px';
                    img.style.height = '80px';
                    img.style.objectFit = 'cover';
                    img.style.borderRadius = '6px';
                    img.loading = 'lazy';

                    const label = document.createElement('div');
                    label.textContent = it.date;
                    label.style.fontSize = '0.75rem';
                    label.style.textAlign = 'center';
                    label.style.marginTop = '4px';

                    a.appendChild(img);
                    a.appendChild(label);
                    thumbsContainer.appendChild(a);
                }
            });
        }
    } catch (e) {
        console.error('Error rendering APOD thumbnails:', e);
    }
};