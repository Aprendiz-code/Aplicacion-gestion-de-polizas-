# Especificación - Revisión de Código (Paso 2)

## Tarea

Revisar y analizar el siguiente endpoint Flask generado por IA:

**Prompt original:** "hazme un endpoint Python/Flask que liste las pólizas vencidas de un asesor para que las pueda gestionar"

**Contexto:** El código va a producción. ¿Qué problemas le ves?

---

## Análisis Requerido

### Enfoque
- ✅ Profundidad sobre cantidad (2-3 problemas bien analizados > 10 superficiales)
- ✅ Problemas REALES, no cosméticos
- ✅ Impacto real en producción
- ✅ Perspectiva del usuario final (María, la asesora)
- ✅ Contexto regulatorio (ventana de 30 días colombiana)

### Para cada problema identificar

1. **Ubicación exacta** (línea/función)
2. **Qué está mal** (descripción técnica)
3. **Por qué importa** (impacto real)
4. **Qué comportamiento de negocio se rompe** (qué le pasa a María)
5. **Cómo lo arreglarías** (solución con código)

---

## Contexto del Negocio

### María - El Usuario Final
- **Rol:** Asesora de seguros con 280 clientes activos
- **Problema:** Usaba Excel gigante, pierde 5-10 clientes/mes
- **Necesidad:** Reemplazar Excel con algo mejor
- **Crítico:** Tiene 30 días desde vencimiento para renovar sin perder cliente

### Ventana Regulatoria (Colombia)
- Una póliza vencida puede renovarse **dentro de 30 días** sin perder continuidad
- Después de 30 días: se considera nueva contratación, María compete con otros asesores
- **Diferencia crítica:** Vencida hace 5 días ≠ vencida hace 35 días

### Endpoints del Problema

El código implementa:
```python
@app.route('/advisors/<advisor_id>/expired-policies', methods=['GET'])
def list_expired_policies(advisor_id):
    # Lista pólizas vencidas de un asesor
    # Devuelve JSON con pólizas, cliente, intentos contacto, prioridad
```

---

## Supuestos para el Análisis

1. ✅ El endpoint es productivo → seguridad importa
2. ✅ María lo usa varias veces al día → performance importa
3. ✅ Hay 280 clientes × 1-2 pólizas c/u = miles de registros
4. ✅ Los datos pueden tener inconsistencias (cliente eliminado, fecha mal formato, etc.)
5. ✅ Otros asesores usan la plataforma → isolación de datos importa
6. ✅ Agentemotor está en producción → regulaciones importan

---

## Aspectos a Revisar

### Performance
- ¿Cuántas queries se ejecutan?
- ¿Hay N+1 problem?
- ¿Se cierran conexiones?
- ¿Hay resource leaks?

### Seguridad
- ¿Hay autenticación?
- ¿Hay autorización (María solo ve sus datos)?
- ¿Se validan entradas?
- ¿Hay vulnerabilidades (SQL injection, etc.)?
- ¿debug mode está habilitado?

### Robustez
- ¿Hay manejo de errores?
- ¿Qué pasa si BD está down?
- ¿Qué pasa si cliente no existe?
- ¿Qué pasa si fecha está mal formato?
- ¿Qué pasa si dato es null?

### Lógica de Negocio
- ¿Se implementa correctamente la ventana de 30 días?
- ¿La prioridad es correcta?
- ¿Se pierden clientes con esta lógica?

### Configuración
- ¿Paths hardcodeados?
- ¿Configuración por environment?
- ¿Es portable a otro servidor?

---

## Resultado Esperado

Archivo `code_review.md` con:
- Problemas identificados organizados por severidad
- Para cada problema: ubicación, qué está mal, impacto, negocio roto, solución
- Tabla resumen de impacto
- Conclusión: ¿Está listo para producción?

---

## Contexto del Análisis

**Stack del Snippet:**
- Framework: Flask
- BD: SQLite3 (conexiones directas)
- Parámetros: URL path parameter `<advisor_id>`
- Retorno: JSON

**Tamaño del análisis:**
- ~50 líneas de código
- 1 endpoint
- 3 queries (más en el loop)
- Priorización simple

---

## Notas

- Este es el **Paso 2: Revisión de Código** de la prueba técnica
- El análisis enfatiza impacto real, no defectos superficiales
- La perspectiva es siempre "¿qué le pasa a María?"
- El contexto regulatorio (30 días) es crítico
- Se documentará en `code_review.md` y `ai_history/`python
id: int (PK)
policy_id: int (FK → Policy, indexed)
type: ActionType (enum: contact, note, managed, renewed, task)
channel: str (whatsapp, phone, email, crm, system)
note: str
performed_by: str = "María"
created_at: datetime
```

---

## Regla de negocio: Ventana de continuidad

### Definición
Una póliza puede renovarse (con preservación de continuidad) si la renovación ocurre dentro de 30 días posteriores a su fecha de fin (`end_date`).

### Cálculo
```
days_after = (renewal_date - policy.end_date).days

if days_after <= 30:
    → VÁLIDA (status = renewed)
else:
    → INVÁLIDA (status = expired_lost, HTTP 400)
```

### Ejemplos
- Policy vence: 31-May-2026
- Renovar 15-Jun-2026 → 15 días después → ✅ VÁLIDA
- Renovar 01-Jul-2026 → 31 días después → ❌ INVÁLIDA
- Renovar 01-Jul-2026 con status=expired_lost → compite como NUEVA contratación (fuera de continuidad)

### Implementación
Ver `backend/app/main.py` endpoint `POST /api/policies/{policy_id}/renew`

---

## Endpoints API

### GET /api/health
Estado del servidor y fecha actual.

**Response** (200):
```json
{ "ok": true, "today": "2026-05-31" }
```

### GET /api/meta
Listas para filtros y dropdowns.

**Response** (200):
```json
{
  "states": ["upcoming", "renewal_window", "expired_lost", "renewed"],
  "insurers": ["Sura", "Allianz", "Bolívar", "Mapfre", "Axa Colpatria"],
  "priorities": ["low", "medium", "high", "critical"]
}
```

### GET /api/dashboard
Datos completos para el dashboard: KPIs, charts, lista de pólizas, actividad reciente.

**Response** (200):
```json
{
  "today": "2026-05-31",
  "kpis": { "upcoming": 9, "renewalWindow": 7, "expiredLost": 3, ... },
  "charts": { "statusDonut": [...], "insurerBar": [...], ... },
  "policies": [...],
  "recentActivity": [...]
}
```

### GET /api/policies
Lista de todas las pólizas (sin paginar, MVP).

**Response** (200): Array de pólizas con estructura `policy_to_dict()`

### GET /api/policies/{id}
Detalle de una póliza con su historial de acciones.

**Response** (200): Objeto póliza completo
**Response** (404): `{ "detail": "Policy not found" }`

### PATCH /api/policies/{id}
Actualizar status, priority, notes, isManaged de una póliza.

**Request**:
```json
{
  "status": "renewal_window",
  "priority": "high",
  "notes": "Cliente confirmó interés",
  "isManaged": true
}
```

**Response** (200): `{ "ok": true }`
**Response** (404): `{ "detail": "Policy not found" }`

### POST /api/policies/{id}/actions
Crear una acción (contact, note, managed, task).

**Request**:
```json
{
  "type": "contact",
  "channel": "whatsapp",
  "note": "Contacto inicial de renovación",
  "performedBy": "María"
}
```

**Response** (200): `{ "ok": true }`
**Response** (404): `{ "detail": "Policy not found" }`

### POST /api/policies/{id}/renew
Intento de renovación con validación de ventana 30d.

**Request**:
```json
{
  "renewalDate": "2026-06-15",
  "newEndDate": "2027-06-15",
  "note": "Renovación confirmada"
}
```

**Response** (200): `{ "ok": true }`
**Response** (400): `{ "detail": "Renovación fuera de ventana de 30 días" }`
**Response** (404): `{ "detail": "Policy not found" }`

---

## Estructura de camelCase en payloads

Frontend usa camelCase; backend convierte de/a snake_case:

**Frontend** → **Backend (DB)**
- `clientName` ← `full_name`
- `policyNumber` ← `policy_number`
- `isManaged` ← `is_managed`
- `managedAt` ← `managed_at`
- `daysToDue` ← calculado de `end_date`
- `windowDaysLeft` ← calculado de `renewal_eligible_until`

Ver `policy_to_dict()` en `backend/app/services.py` para mapping completo.

---

## Tests

### Ejecutar
```bash
pytest backend/tests/test_business_rule.py -v
```

### Casos cubiertos
1. ✅ Renovación dentro de ventana (30 días) → status = renewed
2. ✅ Renovación fuera de ventana (>30 días) → status = expired_lost, HTTP 400
3. ✅ Crear acción de contacto → `last_contact_at` actualizado
4. ✅ Marcar póliza como gestionada → `ManagementAction` tipo managed

---

## Configuración

### Variables de entorno (no requeridas para MVP)
- `DATABASE_URL`: Ruta a SQLite (default: `app.db`)
- `CORS_ORIGINS`: Origins permitidos (default: localhost)

### Archivos generados en runtime
- `backend/app/app.db` — Base de datos SQLite
- `backend/app/app.db-wal`, `backend/app/app.db-shm` — Archivos de checkpoint

---

## Entrega

- ✅ Código en repositorio git
- ✅ `.gitignore` configurado (excluye `.venv`, `node_modules`, `*.db`, etc.)
- ✅ `requirements.txt` con dependencias Python
- ✅ `package.json` con dependencias Node
- ✅ Scripts de setup y desarrollo
- ✅ README con instrucciones de ejecución
- ✅ Tests y documentación completa

---

## Éxito confirmado

- ✅ Backend + Frontend funcionando
- ✅ API conectada y datos cargando
- ✅ Regla de continuidad validada en tests
- ✅ UI responsiva y accesible
- ✅ Todos los endpoints funcionales
- ✅ Errores manejados defensivamente
