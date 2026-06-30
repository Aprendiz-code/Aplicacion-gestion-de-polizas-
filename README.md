# Agentemotor Renewals Desk

Aplicación full stack para gestionar la cartera de pólizas, vencimientos, renovaciones y acciones de María. Dashboard operativo con búsqueda, filtros, gráficas y panel lateral con historial de gestiones.

---

## 🚀 Inicio rápido

### Requisitos
- Python 3.11+
- Node.js 18+
- Git

### Instalación (primera vez)

```bash
# Clonar / abrir carpeta del proyecto
cd agentemotor-renovaciones/agentemotor-renovaciones

# En Linux/macOS:
./scripts/setup.sh

# En Windows (PowerShell):
cd backend && pip install -r requirements.txt
cd ../frontend && npm install
```

### Ejecución

```bash
# Backend + Frontend en desarrollo
./scripts/dev.sh    # Linux/macOS
# (En Windows, abrir dos terminales):
# Terminal 1:
cd backend && uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
# Terminal 2:
cd frontend && npm run dev -- --host 0.0.0.0 --port 5173
```

### URLs
- **Frontend**: http://localhost:5173
- **Backend**: http://127.0.0.1:8000
- **API docs**: http://127.0.0.1:8000/docs

---

## 📋 Qué se construyó

### Backend
- REST API con **FastAPI** + **SQLModel** + **SQLite**
- Endpoints: health, meta, dashboard, policies, actions, renewals
- Validación de regla de negocio: renovación dentro de 30 días tras vencimiento
- Seed automático con datos realistas
- CORS configurado para localhost
- Tests de lógica crítica (4 test cases)

### Frontend
- **React 18** + **TypeScript** + **Vite** + **Tailwind CSS**
- UI responsiva (mobile-first)
- Single-page app con 6 secciones: Inicio, Clientes, Pólizas, Actividad, Tareas, Analítica
- Búsqueda, filtros avanzados y acciones rápidas
- Componentes modulares: `SectionNav`, `Modal`, `ToastList`
- Manejo defensivo de errores de API
- Gráficas con Recharts (pie, bar, line charts)

### Base de datos
- **SQLite** local (archivo `app.db` en backend)
- Modelos: Client, Policy, ManagementAction
- Migraciones automáticas en startup

---

## 🏗️ Arquitectura

```
agentemotor-renovaciones/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app + endpoints
│   │   ├── models.py        # SQLModel + Pydantic DTOs
│   │   ├── services.py      # Lógica de negocio
│   │   ├── db.py            # SQLite setup
│   │   └── seed.py          # Datos iniciales
│   ├── tests/
│   │   └── test_business_rule.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── main.tsx         # App + hooks
│   │   ├── components/
│   │   │   ├── SectionNav.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── ToastList.tsx
│   │   └── styles.css
│   ├── package.json
│   └── vite.config.ts
└── scripts/
    ├── setup.sh
    ├── dev.sh
    └── run-tests.sh
```

---

## 🎯 Decisiones de diseño

- **Backend**: FastAPI + SQLModel (tipado, ligero, fácil de testear)
- **Frontend**: React + Vite (rápido de iterar, producción optimizada)
- **Persistencia**: SQLite local (sin configuración externa, reproducible)
- **UI**: Tailwind CSS (utility-first, responsive de serie)
- **Sidebar**: 220px (legible, balance con contenido)
- **Componentes**: Modularizados para reutilización y mantenimiento

---

## 📊 Endpoints principales

| Método | Path | Descripción |
|--------|------|-------------|
| GET | `/api/health` | Estado y fecha actual |
| GET | `/api/meta` | Listas para filtros (estados, aseguradoras, prioridades) |
| GET | `/api/dashboard` | KPIs, charts y lista de pólizas |
| GET | `/api/policies` | Lista completa de pólizas |
| GET | `/api/policies/{id}` | Detalle + acciones |
| PATCH | `/api/policies/{id}` | Actualizar status, priority, notes, isManaged |
| POST | `/api/policies/{id}/actions` | Crear acción (contact, note, managed, task) |
| POST | `/api/policies/{id}/renew` | Renovar póliza (valida ventana 30d) |

---

## 🧪 Tests

```bash
cd backend
python -m pytest tests/test_business_rule.py -v
# Resultado esperado: 4 passed
```

Cubrimiento:
- ✅ Renovación válida (dentro de 30 días)
- ✅ Renovación inválida (fuera de ventana)
- ✅ Crear acción de contacto
- ✅ Marcar póliza como gestionada

---

## 🔧 Auditoría y mejoras recientes

### Refactorización frontend
- ✅ Extraídos componentes reutilizables (SectionNav, Modal, ToastList)
- ✅ Manejo defensivo de errores en `useDashboard()` hook
- ✅ UI responsiva con breakpoints mobile/tablet/desktop
- ✅ Eliminadas carpetas vacías (`src/lib`, `src/styles`)

### Diseño
- ✅ Sidebar expandido a 220px (de 80px) para navegación legible
- ✅ Panel de detalle móvil accesible en small screens
- ✅ Menú horizontal en móviles

### Build
- ✅ `npm run build` exitoso (18.10 KB CSS, 606.31 KB JS)
- ⚠️ Bundle size >500KB sugiere code-splitting futuro (no bloqueante)

---

## 📝 Qué faltaría para producción

1. **Autenticación**: OAuth2, JWT o similar
2. **Base de datos**: Migrar a Postgres con migrations
3. **Monitorización**: Sentry, logging estructurado
4. **Tests E2E**: Playwright, Cypress
5. **Performance**: Code-splitting, image optimization
6. **Documentación**: Swagger/OpenAPI (ya disponible en `/docs`)
7. **Backups**: Estrategia de persistencia

---

## 💡 Mejoras propuestas

- Añadir scoring automático de clientes por probabilidad de conversión
- Export a CSV de reportes
- Notificaciones push por vencimientos críticos
- Integración con CRM externo
- Historial de cambios completo (audit log)

---

## 🎬 Video demo

[Enlace al video de demostración: máx. 3 minutos]

---

## 📄 Archivos importantes

- `codereview.md` — Auditoría detallada, hallazgos y soluciones
- `spec.md` — Especificación técnica y requisitos
- `README.md` — Este archivo
- `aihistory/` — Historial de cambios y decisiones

---

## ✅ Checklist final

- ✅ Backend funcionando en `127.0.0.1:8000`
- ✅ Frontend funcionando en `localhost:5173`
- ✅ API conectada y datos cargando
- ✅ Tests pasando (4/4)
- ✅ Build exitoso sin errores
- ✅ UI responsiva en móviles
- ✅ Errores manejados defensivamente
- ✅ Código limpio y modular
- ✅ Documentación actualizada

**Listo para demostración y desarrollo futuro.**
