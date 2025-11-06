<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard de Métricas</title>
    <link rel="stylesheet" href="css/style.css">
</head>
<body>
    <?php
    // Variables de configuración
    $api_url = getenv('API_URL') ?: 'http://localhost:5000/api';
    $refresh_interval = 300000; // 5 minutos
    ?>
    
    <script>
        // Configuración desde PHP
        window.API_CONFIG = {
            baseUrl: '<?php echo $api_url; ?>',
            refreshInterval: <?php echo $refresh_interval; ?>
        };
    </script>
    
    <div class="container">
        <header class="header-row">
            <div class="title-col">
                <h1>Dashboard de Métricas</h1>
                <div class="subtitle">Cripto · Clima · NASA</div>
            </div>
            <div class="controls-col">
                <div id="lastUpdate" class="last-update">--:--:--</div>
            </div>
        </header>

        <main>
            <section class="dashboard-grid">
                <!-- Crypto Card -->
                <div class="card" id="cryptoCard">
                    <div class="card-title">Criptomonedas</div>
                    <div id="cryptoContent">
                        <div class="loading">Cargando criptomonedas...</div>
                    </div>
                    <div class="chart-wrapper" style="margin-top:14px;">
                        <canvas id="cryptoChart"></canvas>
                    </div>
                </div>

                <!-- Weather Card -->
                <div class="card" id="weatherCard">
                    <div class="card-title">Clima</div>
                    <div style="margin-bottom:10px;">
                        <input id="cityInput" class="city-input" placeholder="Escribe una ciudad y presiona Enter (ej: Bucaramanga)">
                    </div>
                    <div id="weatherContent">
                        <div class="loading">Cargando clima...</div>
                    </div>
                    <div class="chart-wrapper">
                        <canvas id="weatherChart"></canvas>
                    </div>
                </div>

                <!-- NASA Card -->
                <div class="card" id="nasaCard">
                    <div class="card-title">NASA - APOD</div>
                    <div id="nasaContent">
                        <div class="loading">Cargando imagen del día...</div>
                    </div>
                    <div style="margin-top:12px;">
                        <div class="chart-wrapper">
                            <canvas id="nasaApodChart"></canvas>
                        </div>
                        <div id="nasaApodThumbnails" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;"></div>
                    </div>
                </div>
            </section>
        </main>

    </div>

    <script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.0/chart.umd.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/date-fns@2.30.0/dist/date-fns.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/chartjs-adapter-date-fns@3.0.0/dist/chartjs-adapter-date-fns.bundle.min.js"></script>
    <script src="js/charts.js"></script>
    <script src="js/app.js"></script>
</body>
</html>