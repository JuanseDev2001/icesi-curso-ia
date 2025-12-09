# Diagrama Entidad-Relación (ER)
## Sistema de Seguimiento de Hábitos y Metas

**Fecha de creación**: 9 de diciembre de 2025  
**Versión**: 1.0  
**Autor**: Documentación de Base de Datos - MVP

---

## Propósito

Este documento describe el diseño de la base de datos del sistema de seguimiento de hábitos, incluyendo el modelo entidad-relación, tipos de datos, relaciones, constraints y decisiones de diseño. La base de datos utiliza SQLite como motor y Prisma como ORM.

---

## Diagrama Entidad-Relación

```mermaid
erDiagram
    HABIT ||--o{ HABIT_LOG : "tiene"
    
    HABIT {
        string id PK "CUID - Identificador único"
        string name "Nombre del hábito (requerido)"
        string description "Descripción opcional"
        string frequency "Frecuencia: 'daily' o 'weekly'"
        datetime createdAt "Fecha de creación (auto)"
        datetime updatedAt "Fecha de última actualización (auto)"
    }
    
    HABIT_LOG {
        string id PK "CUID - Identificador único"
        string habitId FK "Referencia a Habit"
        datetime completedAt "Timestamp del check-in (auto)"
        string note "Nota opcional del check-in"
        datetime createdAt "Fecha de creación del registro (auto)"
    }
```

---

## Descripción de Entidades

### Entidad: Habit (Hábito)

Representa un hábito que el usuario desea rastrear de manera recurrente.

#### Atributos

| Columna | Tipo | Constraints | Descripción |
|---------|------|-------------|-------------|
| `id` | String (CUID) | PRIMARY KEY, NOT NULL | Identificador único generado con `cuid()`. Ejemplo: `ckl1b3q0z0000qz9w8z8z8z8z` |
| `name` | String | NOT NULL | Nombre descriptivo del hábito. Máx: 255 caracteres (SQLite TEXT) |
| `description` | String | NULL | Descripción opcional con detalles adicionales del hábito |
| `frequency` | String | NOT NULL | Frecuencia del hábito: `'daily'` (diaria) o `'weekly'` (semanal) |
| `createdAt` | DateTime | NOT NULL, DEFAULT now() | Timestamp de creación del hábito (ISO 8601) |
| `updatedAt` | DateTime | NOT NULL | Timestamp de última actualización (actualizado automáticamente por Prisma) |

#### Validaciones de Negocio

- **name**: No puede estar vacío, mínimo 1 carácter, máximo 100 caracteres (validado en Zod)
- **description**: Opcional, máximo 500 caracteres si se provee (validado en Zod)
- **frequency**: Debe ser exactamente `'daily'` o `'weekly'` (enum en TypeScript, string en SQLite)

#### Índices

- **Primary Key**: `id` (automático en SQLite)
- **Sin índices adicionales** en MVP (suficiente performance para <10k registros)

#### Mapeo de Tabla

- **Nombre en Prisma**: `Habit`
- **Nombre en SQLite**: `habits` (usando `@@map("habits")`)

---

### Entidad: HabitLog (Registro de Check-in)

Representa un check-in individual realizado por el usuario para un hábito específico.

#### Atributos

| Columna | Tipo | Constraints | Descripción |
|---------|------|-------------|-------------|
| `id` | String (CUID) | PRIMARY KEY, NOT NULL | Identificador único del registro de check-in |
| `habitId` | String | FOREIGN KEY, NOT NULL | Referencia al hábito padre (`habits.id`) |
| `completedAt` | DateTime | NOT NULL, DEFAULT now() | Timestamp cuando se completó el hábito (ISO 8601) |
| `note` | String | NULL | Nota opcional del usuario sobre este check-in específico |
| `createdAt` | DateTime | NOT NULL, DEFAULT now() | Timestamp de creación del registro (para auditoría) |

#### Constraints de Integridad

##### Foreign Key: `habitId` → `habits.id`
```prisma
habit Habit @relation(fields: [habitId], references: [id], onDelete: Cascade)
```

**Comportamientos**:
- **ON DELETE CASCADE**: Al eliminar un hábito, todos sus logs se eliminan automáticamente
- **ON UPDATE CASCADE**: Implícito en Prisma (si se cambia el `id` del hábito, se actualizan referencias)

##### Unique Constraint: `(habitId, completedAt)`
```prisma
@@unique([habitId, completedAt])
```

**Propósito**: Prevenir check-ins duplicados para el mismo hábito en la misma fecha/hora.

**Nota**: `completedAt` se redondea al inicio del día (00:00:00) en el backend para permitir solo un check-in diario por hábito diario.

#### Índices

- **Primary Key**: `id` (automático)
- **Unique Index**: `(habitId, completedAt)` (creado por `@@unique`)
- **Foreign Key Index**: `habitId` (creado automáticamente por SQLite en FK)

#### Mapeo de Tabla

- **Nombre en Prisma**: `HabitLog`
- **Nombre en SQLite**: `habit_logs` (usando `@@map("habit_logs")`)

---

## Relaciones

### Habit → HabitLog (Uno a Muchos)

#### Cardinalidad
- **1 Habit** puede tener **0 a N HabitLogs**
- **1 HabitLog** pertenece a exactamente **1 Habit**

#### Representación en Prisma

**Lado Habit (Parent)**:
```prisma
model Habit {
  // ... otros campos
  logs HabitLog[]  // Relación uno-a-muchos
}
```

**Lado HabitLog (Child)**:
```prisma
model HabitLog {
  // ... otros campos
  habitId String
  habit   Habit @relation(fields: [habitId], references: [id], onDelete: Cascade)
}
```

#### Representación en SQLite

```sql
CREATE TABLE habits (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  frequency TEXT NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL
);

CREATE TABLE habit_logs (
  id TEXT PRIMARY KEY,
  habitId TEXT NOT NULL,
  completedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  note TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (habitId) REFERENCES habits(id) ON DELETE CASCADE,
  UNIQUE(habitId, completedAt)
);

CREATE INDEX idx_habit_logs_habitId ON habit_logs(habitId);
```

#### Queries Comunes

##### Obtener hábito con todos sus logs
```typescript
const habit = await prisma.habit.findUnique({
  where: { id: habitId },
  include: { logs: true }
});
```

##### Obtener logs de un hábito en rango temporal
```typescript
const logs = await prisma.habitLog.findMany({
  where: {
    habitId: habitId,
    completedAt: {
      gte: new Date('2025-11-01'),
      lte: new Date('2025-12-31')
    }
  },
  orderBy: { completedAt: 'desc' }
});
```

##### Contar logs por hábito
```typescript
const count = await prisma.habitLog.count({
  where: { habitId: habitId }
});
```

---

## Tipos de Datos

### String vs Text en SQLite

SQLite no distingue entre `VARCHAR`, `TEXT`, `CHAR`. Todos son `TEXT` internamente.

- **Prisma `String`** → **SQLite `TEXT`**
- Sin límite de longitud en SQLite (solo limitado por memoria)
- Validaciones de longitud se hacen en capa de aplicación (Zod)

### DateTime en SQLite

SQLite no tiene tipo `DATETIME` nativo. Almacena fechas como:
- **TEXT** (ISO 8601): `'2025-12-09T14:30:00.000Z'` (Prisma usa este)
- **INTEGER** (Unix timestamp)
- **REAL** (Julian day)

Prisma maneja conversiones automáticamente usando ISO 8601 strings.

#### Ejemplos de Valores DateTime

```typescript
createdAt: "2025-12-09T14:30:00.000Z"  // Formato ISO 8601
completedAt: "2025-12-09T00:00:00.000Z" // Redondeado al inicio del día
```

### CUID (Collision-resistant Unique Identifier)

Generado por `@default(cuid())` en Prisma.

**Ejemplo**: `ckl1b3q0z0000qz9w8z8z8z8z`

**Ventajas sobre UUID**:
- Más corto (25 caracteres vs 36 en UUID)
- Ordenable cronológicamente (prefijo basado en timestamp)
- Mayor resistencia a colisiones que UUID v4

---

## Constraints y Validaciones

### Primary Keys

Ambas tablas usan CUID como primary key:

```prisma
id String @id @default(cuid())
```

**Ventajas**:
- Generación client-side (no depende de auto-increment de BD)
- Seguro para distributed systems (futuro)
- No expone información secuencial (mejor seguridad)

### Foreign Keys

```prisma
habitId String
habit   Habit @relation(fields: [habitId], references: [id], onDelete: Cascade)
```

**Política de eliminación**: `CASCADE`
- Al eliminar un hábito, SQLite automáticamente elimina todos sus logs
- Previene registros huérfanos

### Unique Constraints

```prisma
@@unique([habitId, completedAt])
```

**Propósito**: Prevenir check-ins duplicados.

**Comportamiento**:
- SQLite lanza `SQLITE_CONSTRAINT` error
- Prisma transforma en `PrismaClientKnownRequestError` con code `P2002`
- Backend responde con HTTP 409 Conflict

### Default Values

| Campo | Default | Descripción |
|-------|---------|-------------|
| `Habit.createdAt` | `now()` | Timestamp de creación |
| `Habit.updatedAt` | `now()` | Actualizado en cada `update()` |
| `HabitLog.completedAt` | `now()` | Timestamp del check-in |
| `HabitLog.createdAt` | `now()` | Timestamp de creación del registro |

Prisma maneja `@updatedAt` automáticamente.

---

## Decisiones de Diseño

### 1. ¿Por qué CUID en lugar de Auto-increment INTEGER?

**Decisión**: Usar CUID (String) como primary key

**Justificación**:
- ✅ Generación client-side (menos round-trips a BD)
- ✅ Seguro para sistemas distribuidos (futuro multi-server)
- ✅ No expone información secuencial (seguridad)
- ✅ Compatible con APIs REST (URLs amigables)

**Desventajas**:
- ❌ Mayor tamaño de almacenamiento (25 bytes vs 4-8 bytes)
- ❌ Índices ligeramente más lentos (aceptable en <100k registros)

### 2. ¿Por qué `frequency` como String en lugar de Enum?

**Decisión**: Almacenar como `String` en SQLite, validar como enum en TypeScript

**Justificación**:
- SQLite no tiene tipo `ENUM` nativo
- Validación en capa de aplicación con Zod:
  ```typescript
  frequency: z.enum(['daily', 'weekly'])
  ```
- Flexibilidad para agregar frecuencias en futuro (`monthly`, `custom`)

**Alternativas consideradas**:
- ❌ Tabla separada `frequencies` (over-engineering para MVP)
- ❌ INTEGER con mapping (menos legible en SQL)

### 3. ¿Por qué `completedAt` y `createdAt` separados?

**Decisión**: Dos campos de fecha en `HabitLog`

**Justificación**:
- `completedAt`: Cuándo el usuario completó el hábito (relevante para estadísticas)
- `createdAt`: Cuándo se registró el check-in (relevante para auditoría)

**Caso de uso**: Usuario registra check-in retroactivo del día anterior.

### 4. ¿Por qué no almacenar estadísticas calculadas?

**Decisión**: Calcular rachas y tasas on-read, no almacenar en BD

**Justificación**:
- ✅ Simplicidad: Sin complejidad de invalidación de cache
- ✅ Siempre actualizado: Datos frescos en cada request
- ✅ Menos espacio: No duplicar información derivada
- ✅ SQLite suficientemente rápido para <10k logs

**Alternativa futura**: Agregar tabla `habit_stats` con cache y timestamps de invalidación.

### 5. ¿Por qué no tabla `User` en MVP?

**Decisión**: No implementar autenticación/multi-usuario en MVP

**Justificación**:
- MVP es single-user (base de datos local)
- Simplifica desarrollo y testing
- Fácil agregar después:
  ```prisma
  model User {
    id     String  @id @default(cuid())
    email  String  @unique
    habits Habit[]
  }
  
  model Habit {
    userId String
    user   User @relation(fields: [userId], references: [id])
    // ...
  }
  ```

---

## Normalización

### Forma Normal Actual: 3NF (Third Normal Form)

#### ✅ Cumple 1NF (First Normal Form)
- Todos los atributos son atómicos (no hay arrays ni objetos anidados)
- Cada columna tiene valores de un solo tipo
- Cada registro es único (primary keys)

#### ✅ Cumple 2NF (Second Normal Form)
- No hay dependencias parciales (todos los atributos dependen de la clave completa)
- Ejemplo: En `HabitLog`, tanto `completedAt` como `note` dependen de `id` completo

#### ✅ Cumple 3NF (Third Normal Form)
- No hay dependencias transitivas
- Ejemplo: `habit.name` no depende de `habitLog.completedAt`

### ¿Por qué no 4NF o BCNF?

No es necesario para este caso de uso simple. Las formas normales superiores son útiles en esquemas más complejos con múltiples relaciones many-to-many.

---

## Migraciones

### Historia de Migraciones

#### Migración Inicial (20251202193751_init)

```sql
-- CreateTable
CREATE TABLE "habits" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "frequency" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "habit_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "habitId" TEXT NOT NULL,
    "completedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "habit_logs_habitId_fkey" FOREIGN KEY ("habitId") REFERENCES "habits" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "habit_logs_habitId_completedAt_key" ON "habit_logs"("habitId", "completedAt");
```

### Comandos de Prisma

```bash
# Crear nueva migración
npx prisma migrate dev --name descripcion_del_cambio

# Aplicar migraciones pendientes
npx prisma migrate deploy

# Resetear BD (desarrollo)
npx prisma migrate reset

# Generar Prisma Client
npx prisma generate

# Abrir Prisma Studio (UI visual)
npx prisma studio
```

---

## Ejemplos de Datos

### Ejemplo de Registro Habit

```json
{
  "id": "ckl1b3q0z0000qz9w8z8z8z8z",
  "name": "Meditar 10 minutos",
  "description": "Práctica de mindfulness al despertar",
  "frequency": "daily",
  "createdAt": "2025-12-01T08:00:00.000Z",
  "updatedAt": "2025-12-01T08:00:00.000Z"
}
```

### Ejemplo de Registro HabitLog

```json
{
  "id": "ckl2c4r1a0001qz9w9y9y9y9y",
  "habitId": "ckl1b3q0z0000qz9w8z8z8z8z",
  "completedAt": "2025-12-09T00:00:00.000Z",
  "note": "Sesión muy relajante hoy",
  "createdAt": "2025-12-09T08:15:00.000Z"
}
```

### Ejemplo de Query con Relación

**Request**:
```typescript
const habitWithLogs = await prisma.habit.findUnique({
  where: { id: 'ckl1b3q0z0000qz9w8z8z8z8z' },
  include: { logs: { orderBy: { completedAt: 'desc' }, take: 10 } }
});
```

**Response**:
```json
{
  "id": "ckl1b3q0z0000qz9w8z8z8z8z",
  "name": "Meditar 10 minutos",
  "description": "Práctica de mindfulness al despertar",
  "frequency": "daily",
  "createdAt": "2025-12-01T08:00:00.000Z",
  "updatedAt": "2025-12-01T08:00:00.000Z",
  "logs": [
    {
      "id": "ckl2c4r1a0001qz9w9y9y9y9y",
      "habitId": "ckl1b3q0z0000qz9w8z8z8z8z",
      "completedAt": "2025-12-09T00:00:00.000Z",
      "note": "Sesión muy relajante hoy",
      "createdAt": "2025-12-09T08:15:00.000Z"
    },
    {
      "id": "ckl1d5s2b0002qz9w0a0a0a0a",
      "habitId": "ckl1b3q0z0000qz9w8z8z8z8z",
      "completedAt": "2025-12-08T00:00:00.000Z",
      "note": null,
      "createdAt": "2025-12-08T07:30:00.000Z"
    }
  ]
}
```

---

## Performance y Escalabilidad

### Estimaciones de Tamaño

**Escenario**: Usuario activo con 10 hábitos durante 1 año

- **Hábitos**: 10 registros × ~200 bytes ≈ 2 KB
- **Logs**: 10 hábitos × 365 días × ~150 bytes ≈ 548 KB
- **Total**: ~550 KB/año/usuario

**Conclusión**: SQLite puede manejar fácilmente >10 años de datos de un usuario (<10 MB).

### Índices Recomendados (Futuro)

Si el dataset crece >100k registros:

```sql
-- Índice para filtrado temporal frecuente
CREATE INDEX idx_habit_logs_completedAt ON habit_logs(completedAt);

-- Índice compuesto para queries comunes
CREATE INDEX idx_habit_logs_habit_completed ON habit_logs(habitId, completedAt DESC);
```

### Límites de SQLite

- **Max DB size**: 281 TB (teórico), ~140 TB (práctico)
- **Max row size**: 1 GB
- **Max rows**: 2^64 (virtualmente ilimitado)
- **Concurrent writes**: 1 writer a la vez (suficiente para single-user)

---

## Seguridad

### SQL Injection

**Mitigación**: Prisma usa prepared statements automáticamente.

**Ejemplo seguro**:
```typescript
// ✅ Seguro - Prisma escapa automáticamente
await prisma.habit.findMany({ where: { name: userInput } });

// ❌ Nunca hacer raw SQL con input de usuario sin escape
await prisma.$executeRawUnsafe(`SELECT * FROM habits WHERE name = '${userInput}'`);
```

### Integridad Referencial

**Garantizada por**:
- Foreign keys con `ON DELETE CASCADE`
- Unique constraints
- NOT NULL constraints

SQLite verifica constraints automáticamente.

---

## Testing de Base de Datos

### Estrategia de Testing

1. **Unit tests**: Mockeamos Prisma Client
2. **Integration tests**: Usamos SQLite in-memory
3. **E2E tests**: Usamos BD de test (archivo separado)

### Setup de BD de Test

```typescript
// vitest.setup.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: { db: { url: 'file:./test.db' } }
});

beforeEach(async () => {
  // Limpiar BD entre tests
  await prisma.habitLog.deleteMany();
  await prisma.habit.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
```

---

## Referencias

### Documentación
- [Prisma Schema Reference](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference)
- [SQLite Datatypes](https://www.sqlite.org/datatype3.html)
- [SQLite Foreign Keys](https://www.sqlite.org/foreignkeys.html)

### Herramientas
- **Prisma Studio**: UI visual para explorar datos (`npx prisma studio`)
- **SQLite Browser**: [DB Browser for SQLite](https://sqlitebrowser.org/)
- **ER Diagram Tools**: Mermaid Live Editor, dbdiagram.io

---

## Historial de Cambios

| Versión | Fecha | Cambios |
|---------|-------|---------|
| 1.0 | 2025-12-09 | Versión inicial del diagrama ER y documentación de base de datos |

---

**Documento generado para**: MVP del Sistema de Seguimiento de Hábitos  
**Schema Prisma**: `src/prisma/schema.prisma`  
**Nivel anterior**: [C4 Container Diagram](../architecture/c4-containers.md)  
**Próxima fase**: Fase 1 - Backend Foundations
