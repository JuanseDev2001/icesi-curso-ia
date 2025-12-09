# C4 Model - Context Diagram (Level 1)
## Sistema de Seguimiento de Hábitos y Metas

**Fecha de creación**: 9 de diciembre de 2025  
**Versión**: 1.0  
**Autor**: Documentación de Arquitectura - MVP

---

## Propósito

Este diagrama muestra el contexto del sistema a nivel macro, identificando a los actores externos (usuarios) y las dependencias externas clave. Representa la vista de más alto nivel de la arquitectura C4, mostrando cómo el sistema interactúa con el mundo exterior.

---

## Diagrama de Contexto

```mermaid
C4Context
    title Context Diagram - Sistema de Seguimiento de Hábitos y Metas

    Person(user, "Usuario", "Persona que desea rastrear y mejorar sus hábitos diarios o semanales")
    
    System(habitSystem, "Sistema de Seguimiento de Hábitos", "Permite a los usuarios crear, rastrear y visualizar hábitos con estadísticas y rachas de progreso")
    
    SystemDb_Ext(database, "SQLite Database", "Almacena hábitos, registros de check-ins y datos de progreso")

    Rel(user, habitSystem, "Crea hábitos, registra check-ins, visualiza estadísticas", "HTTPS")
    Rel(habitSystem, database, "Lee/Escribe datos de hábitos y logs", "Prisma ORM")

    UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

---

## Descripción de Elementos

### Actores

#### Usuario
- **Tipo**: Persona
- **Descripción**: Usuario final que interactúa con el sistema web para gestionar sus hábitos personales
- **Responsabilidades**:
  - Crear nuevos hábitos con nombre, descripción y frecuencia (diaria/semanal)
  - Registrar check-ins diarios/semanales para marcar completitud
  - Visualizar estadísticas de progreso (rachas, tasas de completitud)
  - Eliminar hábitos que ya no desea rastrear
- **Tecnología de acceso**: Navegador web moderno (Chrome, Firefox, Safari, Edge)

### Sistema Principal

#### Sistema de Seguimiento de Hábitos
- **Tipo**: Sistema de Software
- **Descripción**: Aplicación web full-stack que gestiona el ciclo de vida completo de hábitos y sus check-ins
- **Funcionalidades clave**:
  - CRUD de hábitos (Create, Read, Delete)
  - Registro de check-ins con prevención de duplicados
  - Cálculo de estadísticas en tiempo real (rachas actuales, rachas máximas, tasas de completitud)
  - Dashboard interactivo con visualización de datos
  - Interfaz responsiva mobile-first
- **Stack tecnológico**: Next.js 16 (App Router), React 19, TypeScript
- **Patrón arquitectónico**: Monolito modular con separación frontend/backend

### Dependencias Externas

#### SQLite Database
- **Tipo**: Sistema de Base de Datos Externo
- **Descripción**: Base de datos relacional embebida que persiste toda la información del sistema
- **Responsabilidades**:
  - Almacenamiento persistente de hábitos (nombre, descripción, frecuencia, fechas)
  - Almacenamiento de logs de check-ins con timestamps
  - Garantizar integridad referencial entre hábitos y logs
  - Soportar queries eficientes para cálculo de estadísticas
- **Tecnología**: SQLite 3 con Prisma ORM como capa de abstracción
- **Ubicación**: Archivo local `dev.db` en directorio `src/prisma/`

---

## Relaciones e Interacciones

### Usuario → Sistema de Seguimiento de Hábitos
- **Protocolo**: HTTPS (HTTP en desarrollo local)
- **Puerto**: 3000 (desarrollo), 443 (producción)
- **Tipo de comunicación**: Request-Response (REST API)
- **Operaciones principales**:
  - GET `/api/habits` - Listar hábitos
  - POST `/api/habits` - Crear hábito
  - DELETE `/api/habits/[id]` - Eliminar hábito
  - POST `/api/habits/[id]/logs` - Registrar check-in
  - GET `/api/habits/[id]/stats` - Obtener estadísticas
- **Formato de datos**: JSON
- **Autenticación**: No implementada en MVP (single-user local)

### Sistema de Seguimiento de Hábitos → SQLite Database
- **Capa de abstracción**: Prisma ORM 5.x
- **Tipo de comunicación**: SQL sobre SQLite protocol
- **Operaciones principales**:
  - `findMany()`, `findUnique()` - Lecturas
  - `create()` - Inserciones
  - `delete()` - Eliminaciones
  - Queries con `include` para relaciones (hábito + logs)
- **Manejo de errores**: Prisma intercepta errores SQLite y los transforma en excepciones tipadas
- **Migraciones**: Controladas por Prisma Migrate (`npx prisma migrate dev`)

---

## Alcance del Sistema

### Dentro del Alcance (MVP)
- ✅ Gestión de hábitos personales (CRUD)
- ✅ Registro de check-ins diarios/semanales
- ✅ Cálculo de rachas actuales y máximas
- ✅ Visualización de estadísticas con gráficos
- ✅ Dashboard responsivo mobile-first
- ✅ Interfaz de usuario moderna con Tailwind CSS

### Fuera del Alcance (Versiones Futuras)
- ❌ Autenticación y multi-usuario
- ❌ Sincronización en la nube
- ❌ Notificaciones push/email
- ❌ Gamificación (logros, badges)
- ❌ Análisis predictivo con IA
- ❌ Compartir hábitos con otros usuarios
- ❌ Exportación de datos (CSV, PDF)
- ❌ Temas personalizables

---

## Contexto de Deployment

### Entorno de Desarrollo
- **Servidor**: Next.js dev server (`npm run dev`)
- **Base de datos**: SQLite local en `src/prisma/dev.db`
- **Puerto**: `http://localhost:3000`
- **Hot reload**: Habilitado para cambios en código

### Entorno de Producción (Futuro)
- **Plataforma sugerida**: Vercel (optimizado para Next.js)
- **Base de datos**: SQLite en filesystem o migración a PostgreSQL
- **CDN**: Vercel Edge Network para assets estáticos
- **Dominio**: TBD (To Be Determined)

---

## Decisiones Arquitectónicas Clave

### 1. ¿Por qué SQLite?
- **Justificación**: MVP de usuario único, sin necesidad de servidor de BD separado
- **Ventajas**: Zero-config, embebido, suficiente para <100k registros
- **Desventajas**: No soporta concurrencia real (limitación aceptable en MVP)
- **Plan de migración**: Prisma permite cambiar a PostgreSQL/MySQL sin cambiar código

### 2. ¿Por qué Monolito (Next.js)?
- **Justificación**: Simplicidad de desarrollo y deployment para MVP
- **Ventajas**: 
  - Un solo proyecto para mantener
  - Shared types entre frontend/backend
  - API Routes collocados con componentes
  - Optimizaciones automáticas de Next.js
- **Desventajas**: Menos escalabilidad que microservicios (aceptable en MVP)

### 3. ¿Por qué Cálculo On-Read vs Cached?
- **Decisión**: Estadísticas calculadas en cada request (endpoint `/api/habits/[id]/stats`)
- **Justificación**: Simplicidad en MVP, datos siempre actualizados
- **Alternativa futura**: Cache con invalidación tras crear logs

---

## Anexos

### Referencias
- [C4 Model Documentation](https://c4model.com/)
- [Next.js 16 Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [SQLite Documentation](https://www.sqlite.org/docs.html)

### Historial de Cambios
| Versión | Fecha | Cambios |
|---------|-------|---------|
| 1.0 | 2025-12-09 | Versión inicial del diagrama de contexto |

---

**Documento generado para**: MVP del Sistema de Seguimiento de Hábitos  
**Próximo nivel**: [C4 Container Diagram](./c4-containers.md)
