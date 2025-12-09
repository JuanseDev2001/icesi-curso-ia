# C4 Model - Container Diagram (Level 2)
## Sistema de Seguimiento de Hábitos y Metas

**Fecha de creación**: 9 de diciembre de 2025  
**Versión**: 1.0  
**Autor**: Documentación de Arquitectura - MVP

---

## Propósito

Este diagrama descompone el sistema en sus contenedores principales (aplicaciones, servicios, almacenes de datos), mostrando las tecnologías utilizadas y cómo se comunican entre sí. Es el segundo nivel del modelo C4 y proporciona una vista de arquitectura técnica de alto nivel.

---

## Diagrama de Contenedores

```mermaid
C4Container
    title Container Diagram - Sistema de Seguimiento de Hábitos y Metas

    Person(user, "Usuario", "Persona que rastrea sus hábitos")

    Container_Boundary(c1, "Sistema de Seguimiento de Hábitos") {
        Container(webapp, "Web Application", "Next.js 16, React 19", "Provee la interfaz de usuario responsiva y componentes interactivos. Server & Client Components")
        
        Container(api, "API Routes", "Next.js App Router", "Expone endpoints REST para operaciones CRUD de hábitos, check-ins y estadísticas")
        
        Container(businessLogic, "Business Logic Layer", "TypeScript + Zod", "Contiene funciones de cálculo de rachas, validaciones y transformaciones de datos")
        
        Container(dataLayer, "Data Access Layer", "Prisma ORM 5.x", "Abstrae operaciones de base de datos con type-safety y migraciones automáticas")
    }

    ContainerDb(database, "Base de Datos", "SQLite 3", "Almacena hábitos, logs de check-ins y metadatos")

    Rel(user, webapp, "Interactúa con la UI", "HTTPS")
    Rel(webapp, api, "Consume endpoints", "JSON/HTTP")
    Rel(api, businessLogic, "Usa funciones de cálculo", "Function calls")
    Rel(api, dataLayer, "Lee/Escribe datos", "Prisma Client")
    Rel(dataLayer, database, "Ejecuta queries SQL", "SQLite Protocol")

    UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

---

## Descripción de Contenedores

### 1. Web Application (Frontend)

#### Tecnologías
- **Framework**: Next.js 16 (App Router)
- **UI Library**: React 19 (Server + Client Components)
- **Styling**: Tailwind CSS 4 (utility-first, mobile-first)
- **State Management**: React hooks + SWR 2.x (data fetching)
- **Component Library**: shadcn/ui (Button, Card, Dialog, Input, etc.)
- **Visualización**: Recharts (gráficos interactivos)

#### Responsabilidades
- **Renderizado Server-Side**: Server Components para SEO y performance
- **Interactividad Client-Side**: Client Components para formularios, check-ins, gráficos
- **Routing**: File-system based routing con App Router (`app/page.tsx`, `app/layout.tsx`)
- **Data Fetching**: SWR con optimistic updates y revalidación automática
- **Validación Frontend**: Zod schemas compartidos con backend
- **Responsive Design**: Breakpoints `sm:`, `md:`, `lg:` para mobile/tablet/desktop

#### Componentes Principales
```
src/app/               → Páginas y layouts
src/components/        → UI reutilizables (HabitCard, HabitForm, HabitChart)
src/hooks/             → Custom hooks (useHabits, useHabitLogs, useHabitStats)
```

#### Flujo de Datos
1. Usuario interactúa con componente (ej: click "Crear Hábito")
2. Client Component ejecuta hook (ej: `useHabits().createHabit()`)
3. Hook realiza POST a API Route (`/api/habits`)
4. Optimistic update: UI se actualiza inmediatamente
5. On success: revalidación de caché SWR
6. On error: rollback automático + mensaje de error

---

### 2. API Routes (Backend)

#### Tecnologías
- **Framework**: Next.js App Router API Routes
- **Runtime**: Node.js 18+ (servidor integrado de Next.js)
- **Validación**: Zod 4.x (runtime type checking)
- **Error Handling**: Try-catch con respuestas JSON tipadas

#### Endpoints Implementados

##### Gestión de Hábitos
```typescript
GET    /api/habits              → Listar hábitos (ordenados por createdAt)
POST   /api/habits              → Crear hábito (body: {name, description?, frequency})
DELETE /api/habits/[id]         → Eliminar hábito (cascade delete de logs)
```

##### Check-ins
```typescript
POST   /api/habits/[id]/logs    → Registrar check-in (body: {note?})
                                   Timestamp automático, previene duplicados
```

##### Estadísticas
```typescript
GET    /api/habits/[id]/stats   → Obtener estadísticas calculadas
                                   Query params: from?, to? (filtro temporal)
                                   Response: {currentStreak, maxStreak, completionRate, ...}
```

#### Estructura de Archivos
```
src/app/api/
├── habits/
│   ├── route.ts                → GET, POST handlers
│   └── [id]/
│       ├── route.ts            → DELETE handler
│       ├── logs/
│       │   └── route.ts        → POST check-in
│       └── stats/
│           └── route.ts        → GET stats
```

#### Manejo de Errores
- **400 Bad Request**: Validación Zod falla
- **404 Not Found**: Habit no existe
- **409 Conflict**: Check-in duplicado (misma fecha)
- **500 Internal Server Error**: Errores Prisma/inesperados

---

### 3. Business Logic Layer

#### Tecnologías
- **Lenguaje**: TypeScript (strict mode)
- **Validación**: Zod 4.x schemas
- **Ubicación**: `src/lib/` y `src/types/`

#### Módulos Principales

##### `src/lib/calculations.ts`
Funciones puras de cálculo de estadísticas:
```typescript
calculateCurrentStreak(logs: HabitLog[], frequency: Frequency): number
calculateMaxStreak(logs: HabitLog[], frequency: Frequency): number
calculateCompletionRate(logs: HabitLog[], habit: Habit): number
getNextExpectedDate(lastLog: HabitLog, frequency: Frequency): Date
```

##### `src/lib/validations.ts`
Esquemas Zod para validación:
```typescript
createHabitSchema: z.object({name, description?, frequency})
createLogSchema: z.object({note?})
```

##### `src/lib/chartUtils.ts`
Transformaciones para visualización:
```typescript
transformLogsToChartData(logs: HabitLog[], groupBy: 'day' | 'week'): ChartDataPoint[]
```

##### `src/types/habits.ts`
Interfaces TypeScript:
```typescript
interface Habit { id, name, description, frequency, createdAt, updatedAt }
interface HabitLog { id, habitId, completedAt, note }
interface HabitStats { currentStreak, maxStreak, completionRate, totalLogs }
```

#### Principios de Diseño
- **Funciones puras**: Sin efectos secundarios
- **Type-safe**: 100% tipado con TypeScript
- **Testeable**: Unidad testeable con Vitest (target 100% coverage)
- **Reusable**: Compartido entre API Routes y componentes

---

### 4. Data Access Layer (Prisma ORM)

#### Tecnologías
- **ORM**: Prisma 5.x
- **Cliente**: `@prisma/client` (auto-generado desde schema)
- **CLI**: `prisma` para migraciones y studio

#### Prisma Schema
```prisma
// src/prisma/schema.prisma
model Habit {
  id          String   @id @default(cuid())
  name        String
  description String?
  frequency   String   // 'daily' | 'weekly'
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  logs        HabitLog[]
}

model HabitLog {
  id          String   @id @default(cuid())
  habitId     String
  habit       Habit    @relation(fields: [habitId], references: [id], onDelete: Cascade)
  completedAt DateTime @default(now())
  note        String?
  
  @@unique([habitId, completedAt])
}
```

#### Operaciones Comunes
```typescript
// Crear hábito
await prisma.habit.create({ data: { name, description, frequency } })

// Listar hábitos con logs
await prisma.habit.findMany({ include: { logs: true }, orderBy: { createdAt: 'desc' } })

// Crear log (con unique constraint)
await prisma.habitLog.create({ data: { habitId, completedAt, note } })

// Eliminar hábito (cascade delete logs)
await prisma.habit.delete({ where: { id } })
```

#### Ventajas de Prisma
- **Type-safety**: Tipos TypeScript auto-generados
- **Migraciones**: Control de versiones de schema (`prisma migrate dev`)
- **Relaciones**: Manejo automático de foreign keys y cascade deletes
- **Prisma Studio**: UI visual para inspeccionar/editar datos (`npx prisma studio`)

#### Configuración
```typescript
// src/lib/prisma.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = global as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma || new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

---

### 5. Base de Datos (SQLite)

#### Tecnologías
- **Motor**: SQLite 3
- **Ubicación**: `src/prisma/dev.db` (desarrollo)
- **Formato**: Archivo binario SQLite

#### Esquema de Tablas

##### Tabla: `Habit`
| Columna | Tipo | Constraints |
|---------|------|-------------|
| id | TEXT | PRIMARY KEY |
| name | TEXT | NOT NULL |
| description | TEXT | NULL |
| frequency | TEXT | NOT NULL |
| createdAt | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updatedAt | DATETIME | NOT NULL |

##### Tabla: `HabitLog`
| Columna | Tipo | Constraints |
|---------|------|-------------|
| id | TEXT | PRIMARY KEY |
| habitId | TEXT | FOREIGN KEY → Habit(id) ON DELETE CASCADE |
| completedAt | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| note | TEXT | NULL |
| UNIQUE | - | (habitId, completedAt) |

#### Índices
- **Automáticos**: Primary keys (id)
- **Unique constraint**: `HabitLog(habitId, completedAt)` crea índice

#### Queries Típicos (generados por Prisma)
```sql
-- Listar hábitos con logs
SELECT h.*, hl.* 
FROM Habit h 
LEFT JOIN HabitLog hl ON h.id = hl.habitId 
ORDER BY h.createdAt DESC;

-- Contar logs en rango temporal
SELECT COUNT(*) 
FROM HabitLog 
WHERE habitId = ? AND completedAt BETWEEN ? AND ?;
```

#### Limitaciones de SQLite (Aceptables en MVP)
- No soporta concurrencia real (write lock a nivel de DB)
- Sin tipos de datos avanzados (JSON, ARRAY)
- Sin stored procedures ni triggers complejos
- Límite teórico: ~140TB, práctico: <100GB

---

## Flujo de Datos Completo

### Ejemplo: Crear Hábito

```
1. Usuario → Web Application
   - Llena formulario en HabitForm
   - Click "Crear"

2. Web Application → API Routes
   - POST /api/habits
   - Body: { name: "Ejercicio", frequency: "daily" }
   - Headers: Content-Type: application/json

3. API Routes → Business Logic
   - Valida con createHabitSchema (Zod)
   - Si falla: return 400 { error: "Validation failed" }

4. API Routes → Data Access Layer
   - prisma.habit.create({ data })

5. Data Access Layer → Database
   - INSERT INTO Habit (id, name, frequency, ...) VALUES (...)
   - SQLite ejecuta y retorna row

6. Database → Data Access Layer
   - Retorna Habit object tipado

7. Data Access Layer → API Routes
   - Retorna Habit object

8. API Routes → Web Application
   - Response: 201 { habit: {...} }

9. Web Application → Usuario
   - SWR actualiza caché (optimistic update ya mostró cambio)
   - Cierra Dialog
   - Muestra toast de éxito
```

### Ejemplo: Calcular Estadísticas

```
1. Usuario → Web Application
   - Click "Ver detalles" en HabitCard

2. Web Application → API Routes
   - GET /api/habits/[id]/stats?from=2025-11-09&to=2025-12-09

3. API Routes → Data Access Layer
   - prisma.habit.findUnique({ 
       where: { id }, 
       include: { logs: { where: { completedAt: { gte, lte } } } } 
     })

4. Data Access Layer → Database
   - SELECT * FROM Habit WHERE id = ?
   - SELECT * FROM HabitLog WHERE habitId = ? AND completedAt BETWEEN ? AND ?

5. Database → Data Access Layer
   - Retorna Habit + HabitLog[]

6. Data Access Layer → API Routes
   - Retorna { habit, logs: [...] }

7. API Routes → Business Logic
   - calculateCurrentStreak(logs, habit.frequency)
   - calculateMaxStreak(logs, habit.frequency)
   - calculateCompletionRate(logs, habit)

8. Business Logic → API Routes
   - Retorna { currentStreak: 5, maxStreak: 12, completionRate: 0.83, ... }

9. API Routes → Web Application
   - Response: 200 { habitId, stats: {...} }

10. Web Application → Usuario
    - Renderiza HabitDashboard con métricas
    - Muestra gráfico con Recharts
```

---

## Comunicación Entre Contenedores

### 1. Web Application ↔ API Routes
- **Protocolo**: HTTP/1.1 (HTTP/2 en producción con TLS)
- **Formato**: JSON
- **Autenticación**: No implementada en MVP (todas las rutas públicas)
- **CORS**: No necesario (mismo origen)
- **Rate limiting**: No implementado en MVP

### 2. API Routes ↔ Business Logic
- **Tipo**: Function calls en memoria (mismo proceso Node.js)
- **Acoplamiento**: Bajo (funciones puras importadas)
- **Performance**: Microsegundos (sin overhead de red)

### 3. API Routes ↔ Data Access Layer
- **Tipo**: Prisma Client API (function calls)
- **Acoplamiento**: Medio (dependencia de Prisma schema)
- **Performance**: Depende de complejidad de query + tamaño de datos

### 4. Data Access Layer ↔ Database
- **Protocolo**: SQLite C API (bindings de Node.js)
- **Ubicación**: Filesystem local (sin red)
- **Performance**: ~1-10ms por query simple
- **Transacciones**: Soportadas por Prisma (`prisma.$transaction`)

---

## Decisiones Técnicas

### 1. Monolito vs Microservicios
**Decisión**: Monolito modular (Next.js)  
**Justificación**:
- MVP con equipo pequeño
- Shared types entre frontend/backend
- Deployment simplificado
- Menor complejidad operacional

### 2. Server Components vs Client Components
**Decisión**: Híbrido (Server por defecto, Client cuando necesario)  
**Justificación**:
- Server: Mejor SEO, menos JavaScript al cliente
- Client: Necesario para interactividad (forms, hooks, eventos)
- Next.js 16 optimiza automáticamente

### 3. Compute-on-Read vs Cache
**Decisión**: Calcular estadísticas en cada request  
**Justificación**:
- Simplicidad en MVP
- Datos siempre actualizados
- Queries de SQLite suficientemente rápidas (<10ms)
- Futura optimización: Redis cache con TTL

### 4. SQLite vs PostgreSQL
**Decisión**: SQLite para MVP  
**Justificación**:
- Zero-config, embebido
- Suficiente para single-user
- Prisma permite migración transparente a PostgreSQL
- Ideal para desarrollo local

---

## Seguridad

### Amenazas Mitigadas
- **SQL Injection**: Prisma usa prepared statements
- **XSS**: React escapa output automáticamente
- **CSRF**: No aplica (sin cookies de sesión en MVP)

### Amenazas No Mitigadas (Fuera de Alcance MVP)
- **Autenticación/Autorización**: No implementada (single-user local)
- **Rate Limiting**: No implementado
- **Input Size Limits**: Confiamos en validación Zod + limites de Next.js

---

## Performance

### Optimizaciones Implementadas
- **Server Components**: Reduce JavaScript bundle
- **Code Splitting**: Next.js automático por rutas
- **SWR**: Cache client-side, reduce requests
- **Optimistic Updates**: UI instantánea
- **Prisma Connection Pooling**: Reuso de conexiones SQLite

### Métricas Esperadas (Desarrollo)
- **Tiempo de carga inicial**: <2s
- **Time to Interactive (TTI)**: <3s
- **API response time**: <50ms (promedio)
- **Bundle size**: <200KB (JS first load)

---

## Escalabilidad

### Limitaciones Actuales
- SQLite: No soporta concurrencia real (write locks)
- Monolito: Escala verticalmente (más RAM/CPU)
- Sin cache: Cada request recalcula estadísticas

### Plan de Escalabilidad Futura
1. **Fase 2**: Agregar Redis para cache de stats (invalidación en POST logs)
2. **Fase 3**: Migrar a PostgreSQL para multi-user
3. **Fase 4**: Separar API en microservicio independiente
4. **Fase 5**: Implementar CDN para assets (Vercel Edge)

---

## Deployment

### Desarrollo Local
```bash
# Instalar dependencias
cd src && npm install

# Inicializar BD
npx prisma migrate dev
npx prisma generate

# Ejecutar dev server
npm run dev  # → http://localhost:3000
```

### Producción (Vercel - Sugerido)
```bash
# Build
npm run build

# Preview
npm run start

# Deploy
vercel --prod
```

#### Configuración Vercel
```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "installCommand": "npm install && npx prisma generate"
}
```

#### Variables de Entorno
```env
DATABASE_URL="file:./dev.db"        # Desarrollo
DATABASE_URL="postgresql://..."     # Producción (futuro)
```

---

## Herramientas de Desarrollo

### Prisma Studio
```bash
npx prisma studio  # → http://localhost:5555
```
UI visual para inspeccionar/editar datos de SQLite.

### Next.js Dev Tools
- React DevTools (inspeccionar componentes)
- Network tab (monitorear API calls)
- Lighthouse (performance audit)

### Testing
```bash
npm test              # Vitest unit tests
npm run test:coverage # Coverage report
npx playwright test   # E2E tests
```

---

## Referencias

### Documentación Técnica
- [Next.js App Router](https://nextjs.org/docs/app)
- [Prisma Client API](https://www.prisma.io/docs/reference/api-reference/prisma-client-reference)
- [SWR Documentation](https://swr.vercel.app)
- [Zod Documentation](https://zod.dev)

### Código de Proyecto
- Schema Prisma: `src/prisma/schema.prisma`
- Configuración Next.js: `src/next.config.ts`
- Tests: `src/__tests__/`

---

## Historial de Cambios

| Versión | Fecha | Cambios |
|---------|-------|---------|
| 1.0 | 2025-12-09 | Versión inicial del diagrama de contenedores |

---

**Documento generado para**: MVP del Sistema de Seguimiento de Hábitos  
**Nivel anterior**: [C4 Context Diagram](./c4-context.md)  
**Próximo nivel**: C4 Component Diagram (Opcional - No en scope del MVP)
