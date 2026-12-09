# UPeU Conecta CRM — Dashboard Gerencial Multi-Embudo

Aplicación construida en **Next.js (App Router) + TypeScript + Tailwind CSS v4 + Recharts**, diseñada a partir del proyecto Stitch **UPeU Conecta CRM — Dashboard Multi-Embudo** con servicios desacoplados listos para **Supabase & Supabase Realtime**.

## Características principales

- **Filtros en cascada reales**:
  - `Periodo` → `Embudo / Secuencia (Selector Maestro)` → `Origen` → `Campus` → `Facultad → Carrera` → `Asesor Comercial`.
  - Cambiar un filtro padre depura automáticamente las opciones válidas de los filtros dependientes y recalcula todos los bloques en tiempo real.
- **Gráficos interactivos**:
  - 6 KPIs ejecutivos con micro-gráficos de área (Recharts) y medidor radial de capacidad del equipo.
  - Evolución semanal de Leads vs. Inscritos con tooltips comparativos.
  - Embudo Dinámico Multi-Etapa (trapezoides SVG suaves con inspector interactivo de retención paso a paso y tiempos de ciclo).
  - Atribución de Canales (Donut interactivo + barras de conversión).
  - Tiempo de Respuesta por Turno vs. Meta SLA de 15 min (gráfico de barras con línea de referencia).
  - Explorador Académico por tabs (`Campus`, `Facultad`, `Carrera`), ROI de Campañas (ROAS / CAC / CPL) y Atribución 1er Contacto vs. Cierre.
  - Centro de Control con simulador interactivo de **Rebalanceo Automático** y **Planificador de Dotación por Turno** (`Escenario Actual` vs. `Plan +2 Turno Noche`).
  - Exportación ejecutiva a CSV con los filtros aplicados.
- **Capa de datos desacoplada lista para Supabase**:
  - Patrón Repository (`src/services/dashboard/types.ts`) con implementaciones intercambiables: `MockDashboardRepository` (modo demo inmediato) y `SupabaseDashboardRepository` (RPC + tablas + suscripción Realtime).
  - Esquema SQL listo para ejecutar en `supabase/schema.sql`.

## Inicio rápido

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Conexión a Supabase

1. Ejecuta `supabase/schema.sql` en el SQL Editor de tu proyecto Supabase.
2. Copia `.env.example` a `.env.local` y completa:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
   NEXT_PUBLIC_DATA_SOURCE=supabase
   ```
3. Reinicia el servidor de desarrollo (`npm run dev`). El tablero activará automáticamente `SupabaseDashboardRepository` y las suscripciones Realtime.
