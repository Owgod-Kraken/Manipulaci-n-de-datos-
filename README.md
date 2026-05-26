# DataMining ITP

Sistema de Minería y Manipulación de Datos para Encuestas del Servicio Social.

Plataforma web moderna para cargar archivos Excel/CSV, visualizar datos, limpiarlos, transformarlos y aplicar técnicas de minería de datos.

## Stack Tecnológico

### Frontend
- React 19 + Vite
- React Router DOM
- Axios
- Bootstrap 5
- Chart.js + React ChartJS 2
- React Icons
- React Toastify

### Backend
- Python + Flask
- Flask-CORS
- Pandas + NumPy
- Scikit-Learn
- SQLAlchemy
- ReportLab (PDF)
- OpenPyXL (Excel)

### Base de Datos
- PostgreSQL (Neon DB)

## Instalación y Ejecución

### Frontend

```bash
cd frontend
npm install
npm run dev
```

El frontend se ejecutará en `http://localhost:3000`

### Backend

```bash
cd backend
pip install -r requirements.txt
python app.py
```

El backend se ejecutará en `http://localhost:5000`

## Credenciales de Acceso

- **Usuario:** `admin`
- **Contraseña:** `admin123`

## Módulos

| Módulo | Descripción |
|--------|-------------|
| Dashboard | KPIs, gráficas y resumen general del sistema |
| Gestión de Archivos | Upload drag & drop de CSV/XLSX |
| Análisis de Datos | Limpieza, transformación, visualización y estadística descriptiva |
| Minería de Datos | Clasificación (Árbol de Decisión, Random Forest) y Clustering (K-Means) |
| Reportes | Exportación a PDF y Excel |

## Características

- Landing page profesional
- Modo oscuro / claro
- Diseño responsive inspirado en Power BI / Tableau
- Drag & drop para subir archivos
- Filtros dinámicos por carrera y semestre
- Gráficas interactivas (Histogramas, Barras, Pastel, Boxplot, Heatmap, Dispersión)
- Estadística descriptiva completa (Media, Mediana, Moda, Máx, Mín, Varianza, Desv. Est.)
- Indicador de progreso durante análisis
- Animaciones suaves

## Dataset Incluido

Encuesta de Conocimiento sobre el Servicio Social en el ITP (20 registros, 14 variables).

## Estructura del Proyecto

```
frontend/
├── src/
│   ├── pages/          # Login, Dashboard, Upload, Analytics, Mining, Reports
│   ├── components/     # Sidebar, Navbar, KPI, Charts/
│   ├── services/       # API client (Axios)
│   ├── context/        # ThemeContext (dark/light mode)
│   └── styles/         # Global CSS
│
backend/
├── app.py              # Flask application
├── routes/             # API endpoints
├── models/             # SQLAlchemy models
├── services/           # Business logic
├── dataset/            # Default dataset
├── uploads/            # User uploaded files
└── reports/            # Generated reports
```

## Despliegue en Producción

### Frontend en Netlify

1. Inicia sesión en [Netlify](https://app.netlify.com/)
2. Haz clic en **"Add new site"** → **"Import an existing project"**
3. Conecta tu repositorio de GitHub (`Owgod-Kraken/Manipulaci-n-de-datos-`)
4. Configura:
   - **Base directory:** `frontend`
   - **Build command:** `npm run build`
   - **Publish directory:** `frontend/dist`
5. En **Environment variables**, agrega:
   - `VITE_API_URL` = `https://TU-BACKEND-EN-RENDER.onrender.com` (la URL de tu backend en Render)
6. Haz clic en **"Deploy site"**

> **Nota:** El archivo `netlify.toml` ya está configurado en el repositorio. Solo necesitas agregar la variable de entorno `VITE_API_URL` con la URL de tu backend.

### Backend en Render

1. Inicia sesión en [Render](https://render.com/)
2. Haz clic en **"New"** → **"Web Service"**
3. Conecta tu repositorio de GitHub
4. Configura:
   - **Root Directory:** `backend`
   - **Runtime:** Python
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --timeout 120`
5. En **Environment variables**, agrega:
   - `DATABASE_URL` = `postgresql://neondb_owner:npg_nc0DQ3wJOMGL@ep-quiet-darkness-apiten8d-pooler.c-7.us-east-1.aws.neon.tech/neondb?sslmode=require`
6. Haz clic en **"Create Web Service"**

> **Importante:** Después de desplegar el backend en Render, copia la URL del servicio (ej: `https://datamining-itp-api.onrender.com`) y actualiza la variable `VITE_API_URL` en Netlify. También actualiza la línea de proxy en `netlify.toml` reemplazando `YOUR_RENDER_BACKEND_URL` con la URL real.

### Orden de Despliegue
1. **Primero** despliega el backend en Render
2. Copia la URL del backend
3. **Después** despliega el frontend en Netlify con `VITE_API_URL` apuntando al backend

## Instituto Tecnológico de Pachuca - Proyecto Final 2026
