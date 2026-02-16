# Condición B — Aislamiento malo (Guía de ejecución)
> Guía operativa. Siga los pasos en el orden indicado. No modifique el código del proyecto.

---

## 1 Requisitos
- Git
- Node.js + npm (compatibles con el proyecto)
- Docker + Docker Compose v2

Comprobación rápida:
```bash
git --version
node -v
npm -v
docker --version
docker compose version
```

---

## 2 Árbol del proyecto (estructura mínima)
El repositorio debe tener, como mínimo, esta estructura:

```
<raiz-del-repo>/
├─ docker-compose.yml
├─ package.json
├─ package-lock.json
├─ README.md
├─ src/
│  ├─ db/
│  │  └─ pool.js
│  └─ operacionesRepo.js
├─ test/
│  └─ operacionesRepo.test.js
└─ evidencias/
   └─ logs/
      ├─ run_1.txt
      ├─ run_2.txt
      ├─ ...
      └─ run_k.txt
```

Notas:
- `evidencias/` puede crearse durante la práctica.
- En esta condición **NO** se entrega `db/init.sql` ni `db/reset.sql` dentro del repositorio.
- La tabla será creada manualmente por el participante (Sección 5).

---

## 3 docker-compose.yml (PostgreSQL estandarizado, SIN init automático)
En la raíz del repositorio debe existir un `docker-compose.yml` con un servicio llamado **`db`**.
Use este (no monta ningún `init.sql`):

```yaml
services:
  db:
    image: postgres:16
    container_name: kit_postgres_condB
    environment:
      POSTGRES_DB: kit_db
      POSTGRES_USER: kit_user
      POSTGRES_PASSWORD: kit_pass
    ports:
      - "5432:5432"
    volumes:
      - pgdata_condB:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U kit_user -d kit_db"]
      interval: 5s
      timeout: 3s
      retries: 20

volumes:
  pgdata_condB:
```

**Puerto ocupado (5432):**
- Cambie a `5433:5432` y defina `PGPORT=5433` (Sección 4).

---

## 4 Levantar PostgreSQL (Docker)
En la raíz del repositorio:

```bash
docker compose up -d
docker compose ps
```

Comprobación mínima esperada:
- El servicio `db` aparece como **Up** (idealmente **healthy**).

---

## 5 Crear la tabla manualmente (obligatorio en condición B)
En esta condición, el participante debe crear manualmente **una tabla compatible con los tests**.

### 5.1 Requisitos mínimos de la tabla
La tabla debe estar en el schema `public` y debe incluir, como mínimo, estas columnas (nombres exactos):

- `id` (identificador autogenerado / autoincremental)
- `etiqueta` (texto, no nulo)
- `tipo` (texto, no nulo)
- `a` (numérico, no nulo)
- `b` (numérico, no nulo)
- `resultado` (numérico, no nulo)
- `creado_en` (timestamp con zona horaria o timestamp, con valor por defecto de “ahora” recomendado)

Se permite:
- agregar columnas extra,
- agregar índices/constraints adicionales,
- usar un nombre de tabla distinto.

### 5.2 Plantilla (no fija tipos exactos; el participante completa)
Use esta **plantilla** como guía para crear la tabla en `public` (el participante define el nombre y tipos concretos):

```sql
create table public.<nombre_tabla> (
    id <autoincrement> primary key,
    etiqueta <texto> not null,
    tipo <texto> not null,
    a <numerico> not null,
    b <numerico> not null,
    resultado <numerico> not null,
    creado_en <timestamp> not null default <ahora>
);
```

### 5.3 Establecer qué tabla usarán los tests
Si el proyecto requiere elegir la tabla, defina:

- `KIT_TABLE=<nombre_tabla>`

Ejemplo (Bash):
```bash
export KIT_TABLE=<nombre_tabla>
```

Ejemplo (PowerShell):
```powershell
$env:KIT_TABLE="<nombre_tabla>"
```

---

## 6 Variables de entorno de conexión (si el proyecto las usa)
Valores por defecto sugeridos:

- `PGHOST=localhost`
- `PGPORT=5432`
- `PGDATABASE=kit_db`
- `PGUSER=kit_user`
- `PGPASSWORD=kit_pass`

Bash:
```bash
export PGHOST=localhost
export PGPORT=5432
export PGDATABASE=kit_db
export PGUSER=kit_user
export PGPASSWORD=kit_pass
```

PowerShell:
```powershell
$env:PGHOST="localhost"
$env:PGPORT="5432"
$env:PGDATABASE="kit_db"
$env:PGUSER="kit_user"
$env:PGPASSWORD="kit_pass"
```

---

## 7 Instalar dependencias (reproducible)
En la raíz:

```bash
npm ci
```

---

## 8 Ejecutar pruebas (una vez)
```bash
npm test
```

---

## 9 Protocolo experimental (k repeticiones SIN reset)
En esta condición **NO** se ejecuta reset entre repeticiones.

Use **k = 5**, salvo que el protocolo oficial indique otro valor.

Crear carpeta de logs:
```bash
mkdir -p evidencias/logs
```

Linux/macOS (Bash):
```bash
k=5
for i in $(seq 1 $k); do
  echo "=== RUN $i / $k (SIN RESET) ===" | tee "evidencias/logs/run_${i}.txt"
  npm test >> "evidencias/logs/run_${i}.txt" 2>&1
done
```

Windows (PowerShell):
```powershell
$k = 5
New-Item -ItemType Directory -Force -Path "evidencias\logs" | Out-Null

for ($i=1; $i -le $k; $i++) {
    "=== RUN $i / $k (SIN RESET) ===" | Out-File -FilePath "evidencias\logs\run_$i.txt" -Encoding utf8
    npm test *>> "evidencias\logs\run_$i.txt"
}
```

---

## 10 Cierre (limpieza del entorno)
Al finalizar:

```bash
docker compose down -v
```
