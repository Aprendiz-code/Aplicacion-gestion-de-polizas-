# Historial de IA - Paso 2: Revisión de Código
**Fecha:** 1 de Junio de 2026  
**Herramienta:** GitHub Copilot (Claude Haiku 4.5)  
**Etapa:** Revisión de código - Análisis del endpoint Flask

---

## Tarea Solicitada

El usuario solicita realizar el **Paso 2** de la prueba técnica de Agentemotor: la revisión de código de un endpoint Flask generado por IA.

**Prompt Original del Endpoint:**
"hazme un endpoint Python/Flask que liste las pólizas vencidas de un asesor para que las pueda gestionar"

**Objetivo de la Tarea:**
Analizar el código como si fuera a producción e identificar problemas reales con:
- Ubicación exacta (línea/función)
- Qué está mal
- Por qué importa (impacto real en producción)
- Qué comportamiento de negocio se rompe
- Cómo lo arreglaría

---

## Proceso de Análisis

### 1. Revisión Inicial del Código
Se revisó el endpoint Flask proporcionado en el PDF que incluía:
- Conexión a base de datos SQLite
- Query para obtener pólizas vencidas
- Loop para procesar cada póliza
- Priorización simple de urgencia
- Retorno en JSON

### 2. Identificación de Problemas

El análisis identificó **10 problemas críticos** organizados por severidad:

#### Problemas de **SEVERIDAD CRÍTICA (🔴):**
1. **N+1 Query Problem** - Cada póliza dispara 2 queries adicionales → performance inutilizable
2. **No cierra conexiones BD** - Resource leak → sistema cae después de ~100 requests
3. **Sin autenticación/autorización** - Datos expuestos → breach de privacidad
4. **debug=True en producción** - Stack traces exponen código fuente
5. **Prioridad ignora regulatorio** - Lógica de negocio completamente rota

#### Problemas de **SEVERIDAD ALTA (🟠):**
6. **Sin manejo de errores** - Crashes silenciosos
7. **Sin validación de entrada** - Errores impredecibles
8. **Sin validación de formato de fecha** - Crashes si datos varían
9. **Null handling** - Crashes si cliente no existe

#### Problemas de **SEVERIDAD MEDIA (🟡):**
10. **Hardcoded database path** - No portable a producción

### 3. Contexto del Negocio

Cada problema se analizó desde la perspectiva de **María** (la asesora):
- Cómo impacta su flujo de trabajo
- Qué hace que pierda clientes
- Cómo afecta la "ventana de 30 días regulatoria" crítica
- Por qué volvería a su Excel

### 4. Análisis Detallado para Cada Problema

Para cada uno de los 10 problemas se proporcionó:

**Ejemplo: Problema #1 (N+1 Queries)**
- Ubicación: Línea 27-39 en el loop
- Qué está mal: 3 queries por póliza en lugar de 1 JOIN
- Impacto: Page load 30+ segundos
- Negocio: María abandona herramienta
- Solución: Usar JOIN de tabla única

**Ejemplo: Problema #10 (Prioridad Incorrecta)**
- Ubicación: Línea 43
- Qué está mal: Usa `days_overdue > 7` ignorando ventana de 30 días regulatoria
- Impacto: Regla de negocio más importante del sistema está ignorada
- Negocio: María no sabe que un cliente ya se perdió (pasados 30 días)
- Solución: Implementar 4 niveles: `normal`, `urgent`, `critical`, `lost`

### 5. Tabla Resumen de Impacto

Se creó una tabla comparativa que muestra:
- Problema
- Severidad
- Impacto directo a María

### 6. Conclusión

El código es un **MVP/prototipo, NO está listo para producción**. 

Los problemas son **profundos y estructurales** (no cosméticos):
- Arquitectura deficiente
- Security vulnerabilities
- Lógica de negocio rota

Se detalla una lista de 10 mejoras necesarias antes de deployar.

---

## Decisiones Tomadas Durante el Análisis

1. **Enfoque en el negocio:** Cada problema explica qué le sucede a María concretamente
2. **Profundidad sobre cantidad:** Se priorizó analizar bien 2-3 problemas críticos antes que mencionar defectos menores
3. **Prioridad regulatoria:** Se identificó que el problema #10 es el más crítico porque ignora la "ventana de 30 días" que es el core del negocio
4. **Soluciones concretas:** Cada problema incluye código de arreglo, no solo recomendaciones vagas

---

## Archivos Generados

- `code_review.md` - Análisis completo de los 10 problemas (documentación final)

---

## Reflexión sobre la IA

La IA (GitHub Copilot) fue útil para:
- ✅ Estructurar el análisis de forma clara
- ✅ Generar explicaciones técnicas detalladas
- ✅ Proporcionar código de ejemplo para cada solución
- ✅ Organizar los problemas por severidad

Limitaciones encontradas:
- La IA generó el endpoint original (el que ahora revisamos), ilustrando el problema de usar IA sin revisión crítica
- Sin guidance, la IA puede producir código que funciona pero tiene defectos graves

---

## Tiempo Invertido en Este Paso

- Análisis inicial: 5 min
- Identificación de problemas: 15 min
- Redacción de análisis detallado: 20 min
- Revisión y refinamiento: 10 min
- **Total: ~50 minutos**

---

## Próximos Pasos (No Incluidos en Paso 2)

El paso 2 es SOLO la revisión de código. Para la entrega completa, faltaría:
- Paso 1: Construir la aplicación (YA EXISTE)
- Estructuras finales: spec.md, README.md, ai_history/, src/, tests/
