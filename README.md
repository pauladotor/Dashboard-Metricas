# Dashboard de Métricas

Este proyecto contiene un backend en Python (Flask) que actúa como proxy a APIs públicas (OpenWeather, NASA y CoinGecko) y un frontend estático que usa Chart.js para graficar métricas.

Contenido principal:
- `Backend/` - código Python (Flask) y servicios.
- `frontend/` - archivos estáticos (HTML, CSS, JS) que muestran los gráficos.
- `Dockerfile` - construye la imagen del backend.
- `docker-compose.yml` - orquesta backend y frontend (nginx)

Rápido: ejecutar con Docker Compose

1) Copia las variables de entorno reales a partir del ejemplo y crea un archivo `.env` local:

   copy .env.example .env

2) Edita `.env` y coloca tus claves reales.

3) Levantar con docker-compose:

   # En Windows (cmd.exe)
   docker compose up --build

El frontend quedará en http://localhost:8080 y el backend en http://localhost:5000.

CI / CD
- Se añadió un workflow en `.github/workflows/ci-cd.yml` que construye la imagen del backend y la empuja a Docker Hub.
- Para que funcione, añade los siguientes secrets en el repositorio de GitHub: `DOCKERHUB_USERNAME` y `DOCKERHUB_TOKEN`.

Notas de seguridad
-- No subas claves reales a repositorios públicos. Se incluye `.env.example` para referencia. Crea tu propio `.env` local a partir de ese ejemplo y NO subas ese archivo al repositorio.

Siguientes pasos sugeridos
- (Opcional) Añadir tests unitarios para los servicios del backend.
- (Opcional) Configurar despliegue a un servidor (usando SSH) o a un registry como AWS ECR / Azure ACR.
