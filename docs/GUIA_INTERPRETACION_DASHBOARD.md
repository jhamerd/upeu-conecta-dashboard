# Guía de Interpretación Gerencial — UPeU · Conecta CRM Analytics

> **Propósito de este documento:** Explicar, apartado por apartado, qué mide cada bloque del tablero **UPeU · Conecta CRM Analytics**, cómo se calculan sus indicadores, cómo interpretar sus colores y umbrales, y qué decisiones comerciales o de marketing tomar a partir de cada señal.
>
> **URL en producción:** https://upeu-conecta-dashboard.vercel.app  
> **Zona horaria operativa:** `America/Lima (UTC-5)`  
> **Fuente de datos:** Supabase Realtime (`public.crm_leads`, `public.crm_advisors`, `public.crm_campaigns`, `public.crm_campus_goals`) sincronizado con Conecta CRM.

---

## 0. Encabezado y Barra de Filtros en Cascada

El encabezado controla el **corte exacto de datos** que alimenta a todos los bloques del tablero simultáneamente.

### Indicadores superiores
- **Badge `Supabase Realtime` (verde):** confirma que el tablero está conectado a la base de datos en vivo y escucha cambios automáticos (`INSERT`/`UPDATE`) sin necesidad de recargar la página.
- **Badge violeta (`Vista Consolidada · 5 Macro-Fases` o nombre del embudo):** indica si estás viendo ambos embudos homologados o el detalle de etapas de un embudo específico.
- **Botón `Exportar Ejecutivo`:** descarga un archivo `.csv` compatible con Excel que contiene los KPIs, etapas del embudo y campañas respetando exactamente los filtros activos en ese momento.

### Fila 1 — Contexto Principal
1. **Selector de Fechas Dinámico (`Date Range Picker`, UTC-5 Perú):**
   - Permite elegir 9 presets rápidos en 1 clic (`Hoy`, `Ayer`, `Últimos 7 días`, `Esta semana`, `Semana pasada`, `Últimos 30 días`, `Este mes`, `Mes pasado`, `Convocatoria Vigente`) o un rango personalizado en el calendario visual.
   - **Switch `Comparar vs. periodo anterior`:** cuando está activo, los badges de variación (`+14.2%`, `+1.4 pp`, etc.) comparan el rango elegido contra el periodo inmediatamente anterior de exactamente la misma duración en días.
2. **Embudo / Secuencia (selector maestro en violeta):**
   - `Todos los Embudos`: homologa los leads de ambos embudos en **5 Macro-Fases** ejecutivas.
   - `Admisión Pregrado Pauta Digital`: filtra los leads del embudo `open Admisión Pregrado Pauta Digital` y despliega sus etapas reales (`Nuevo / Sin gestionar`, `Registrado en landing`, `En contacto`, `Interesado / Propuesta enviada`, `Inscrito`).
   - `Admisión EAD`: filtra los leads del embudo `open Admisión EAD` (`Sin trabajar`, `Pre-calificado`, `Contactado`, `Interesado`, `Inscrito EAD`).
3. **Campus:** segmenta por `Lima (Ñaña)`, `Juliaca` o `Tarapoto`. *(Nota: los leads de EAD que no especifican sede se muestran en `Todos los Campus` como `EAD / Nacional`).*

### Fila 2 — Segmentación Comercial y Académica (Filtros en Cascada)
4. **Tráfico (`Origen`):** filtra entre `Meta Ads (Facebook)` y `Google Search Ads`. Al elegir un canal, el filtro siguiente (`Pauta / Campaña`) muestra automáticamente solo las campañas de esa red.
5. **Pauta / Campaña (`utm_campaign` / `utm_content`):** permite buscar por palabra clave (ej. `"Sistemas"`, `"Derecho"`, `"Juliaca"`, `"PRE"`) y marcar **una o varias campañas a la vez** mediante checkboxes.
6. **Facultad → Escuela / Programa (encadenados):** al elegir una facultad (`FIA`, `FCS`, `FCE`, `FACIHED`), la lista de escuelas se depura automáticamente a las carreras de esa facultad. Si eliges primero una carrera, su facultad se sincroniza sola.
7. **Asesor Comercial:** audita el desempeño y la cola de un asesor individual.
8. **Píldora roja `Limpiar filtros (N)`:** aparece solo cuando hay filtros activos y restaura el tablero a la vista global de convocatoria en 1 clic.

---

## 1. Bloque de 6 KPIs Ejecutivos (Tarjetas con Micro-Gráficos)

Ofrece una fotografía inmediata de la salud del embudo en menos de 10 segundos.

| Tarjeta KPI | Qué mide | Cómo interpretarla | Qué decisión dispara |
|---|---|---|---|
| **1. Leads Totales Captados** | Total de contactos únicos (`Contact Id`) creados en el rango de fechas, junto con su proporción `Pauta %` vs `Orgánico %` y curva de tendencia (sparkline). | Mide la fuerza de atracción de marketing. Una curva ascendente confirma aceleración de demanda; una caída brusca sugiere pauta pausada o fatiga creativa. | Ajustar inversión diaria o revisar estado de campañas en Meta/Google Ads. |
| **2. Perfilados por NOA IA** | Porcentaje de leads perfilados directamente por el Agente NOA IA y su distribución de temperatura: **Caliente** (rojo coral), **Tibio** (ámbar) y **Frío** (azul). | **Estado actual: `Sin datos`.** Los 7 archivos Excel actuales no contienen campos del Agente NOA IA, por lo que no se infieren porcentajes artificiales. Cuando se active el webhook de Conecta CRM (con `🔥 Nivel de interés` y `📝 Resumen IA`), esta tarjeta se poblará automáticamente (meta sugerida: ≥ 75%). | Conectar el webhook `/api/webhooks/conecta-crm` o exportar los campos del Agente IA para habilitar el monitoreo de temperatura en vivo. |
| **3. Cola Crítica Sin Gestionar** | Cantidad de leads activos sin primer contacto registrado (`first_managed_at` nulo) y cuántos superan el límite de **SLA > 15 min** (punto rojo pulsante). | **Es la alerta operativa más urgente.** Cada lead que pasa > 15 min sin respuesta reduce drásticamente su probabilidad de contacto efectivo. | Reasignar leads de inmediato, reforzar turno saturado o disparar campaña de reactivación IA. |
| **4. Contactabilidad Efectiva** | Porcentaje y total de leads que pasaron a conversación bidireccional (`Contactado`, `En contacto`, `Interesado`, `Inscrito`). | **Referencia saludable: ≥ 65%–70%.** Si es baja (< 45%) con alta cola sin gestionar, el problema es capacidad comercial; si la cola es baja pero contactabilidad sigue baja, el problema es calidad de teléfonos o formularios. | Auditar si el freno es falta de llamadas/WA o baja calidad de pauta. |
| **5. Conversión Final (Lamb Admisión)** | Porcentaje de `Inscritos / Leads Totales`, mostrando conteo de `Inscritos` e `Ingresantes`. | **Referencia saludable pauta digital: 6%–12%.** Si es muy baja (< 2%) pese a tener muchos `Contactados` o `Interesados`, revisar si existe sub-registro en CRM (cierres en Lamb que no se actualizan en Conecta CRM). | Conciliar leads interesados contra matrículas reales en Lamb Admisión y revisar argumentos de cierre. |
| **6. Capacidad del Equipo (Saturación)** | Medidor radial semi-circular que compara el total de leads activos asignados contra la capacidad máxima recomendada (`45 leads activos × número de asesores`). | • **Verde (`< 82%`):** carga óptima.<br>• **Ámbar (`82%–88%`):** zona de alerta.<br>• **Rojo (`> 88%`):** equipo saturado; las colas crecerán inevitablemente. | Redistribuir cartera o incorporar asesores de refuerzo antes de subir pauta. |

---

## 2. Detalle Operativo de Pautas, Escuelas y Leads (Conecta CRM)

Es el módulo de auditoría granular para pasar del dato macro al detalle exacto de cada campaña y cada contacto. Tiene **3 pestañas**:

### Pestaña 1 — `Campañas UTM`
Muestra una fila por cada código `utm_campaign` real con:
- **Plataforma** (`Meta Ads` / `Google Ads`) y **Embudo / Origen**.
- **Inversión ($ USD)** y **CPL Meta ($)** (para las campañas con gasto cargado; marca `Pendiente` en Google Search o EAD mientras falte cargar su inversión).
- **Flujo completo por campaña:** `Leads` → `Sin trabajar` → `Contactados` → `Interesados` → `Inscritos` → `Descartados` → `% Contactabilidad`.
- **Interacción:** hacer clic sobre cualquier fila filtra **todo el dashboard** a esa campaña específica.
- **Cómo interpretarla:** busca campañas con **muchos leads pero baja contactabilidad** (dinero bien invertido en marketing que ventas no está atendiendo) y campañas con **alta inversión y pocos leads/interesados** (candidatas a pausa o cambio creativo).

### Pestaña 2 — `Escuelas, Modalidades y Search`
- **Escuelas Profesionales y Tipos de Pre (izquierda):** ranking por demanda real. Hacer clic en cualquier escuela filtra todo el tablero por esa carrera. Permite ver qué programas traccionan más y cuáles tienen mejor tasa de contacto.
- **Distribución por Modalidad (arriba derecha):** muestra el peso real de `A Distancia`, `Semi-presencial`, `Presencial` y `Virtual`. Útil para dimensionar horarios y discursos comerciales.
- **Términos de Búsqueda · Google Search (abajo derecha):** muestra los keywords exactos (`utm_term`) con los que los postulantes buscaron a la UPeU (ej. `upeu juliaca`, `costos upeu`, `examen de admision upeu`). Hacer clic en cualquier término te lleva directo al Explorador de Leads filtrado por esa búsqueda.

### Pestaña 3 — `Explorador de Leads`
- Tabla paginada con buscador instantáneo (por nombre, teléfono, `Contact Id`, escuela, campaña, término o asesor).
- Permite **auditar casos puntuales**: verificar si un lead de alto valor realmente fue contactado, qué oportunidad exacta tiene en Conecta CRM (al pasar el mouse sobre la etapa ves el texto crudo de `Opportunities`) y cuándo ingresó en hora de Lima (`-05`).

---

## 3. Avance hacia la Meta de Inscritos

Muestra qué tan cerca está cada campus de cumplir el objetivo oficial de la convocatoria (`crm_campus_goals`):
- **Píldora azul superior:** días restantes para el cierre y `% global alcanzado` (`inscritos actuales / meta total`).
- **Tarjetas por sede (`Lima 900`, `Juliaca 550`, `Tarapoto 350`):**
  - El color de la barra indica ritmo relativo (`Verde` en ruta, `Azul` estable, `Ámbar` rezagado).
  - **Interacción:** hacer clic en una tarjeta de campus filtra todo el tablero a esa sede (vuelve a hacer clic para ver todas).
- **Cómo interpretarlo:** compara el `% de avance` contra el `% de tiempo transcurrido` de la convocatoria. Si faltan pocos días y el avance está por debajo del ritmo esperado, prioriza campañas con cierre rápido y limpia la cola de `Interesados / Propuesta enviada`.

---

## 4. Insights Estratégicos Automatizados

Banner de lectura rápida generado dinámicamente según el corte actual en 3 ejes:
1. **Capacidad (Ámbar / Verde):** señala el tiempo de respuesta en Turno Noche frente a la meta de 15 min.
2. **Rendimiento de Canal (Verde):** compara el peso y conversión de Pauta Digital frente a Orgánico.
3. **Cola y Seguimiento (Coral / Verde):** cuantifica cuántos leads están actualmente por encima de los 15 minutos sin primer contacto en el filtro actual.

---

## 5. Evolución Temporal (Leads vs. Inscritos) y Top 5 Motivos de Descarte

### Izquierda — Curvas Suaves: Leads vs. Inscritos
- **Granularidad inteligente según el rango de fechas:**
  - `1 día` (`Hoy` / `Ayer`): gráfico **por hora** (`08h – 22h` UTC-5) para detectar horas pico.
  - `2 a 14 días`: gráfico **diario** (`DD/MM`).
  - `15+ días` (`30d` / `Convocatoria`): gráfico **semanal** (`Sem 1 – Sem 8`).
- **Cómo leer las dos curvas:** la línea **azul marino** representa *Leads Captados* y la línea **verde esmeralda** representa *Inscritos (×10 en escala visual)* para poder comparar la forma de ambas tendencias en el mismo plano. Al pasar el cursor verás los valores reales exactos y la **conversión semanal (%)**.
  - Si la curva azul sube empinada pero la verde se queda plana, hay **acumulación en el embudo** (marketing acelera más rápido de lo que ventas procesa o cierra).

### Derecha — `¿Por qué perdemos leads?` (Top 5 Motivos de Descarte)
- Agrupa todos los leads con estado `descartado` según su `discard_reason`.
- **Cómo interpretarlo:**
  - Si domina **`No responde / No califica`**: el problema suele ser demora en el primer contacto o segmentación demasiado amplia en anuncios.
  - Si domina **`Factor económico / pensión`**: activar argumentos de becas, convenios o financiamiento desde el primer contacto.
  - Si domina **`Horarios / modalidad`**: redirigir leads de Pregrado presencial hacia **Admisión EAD**.

---

## 6. Embudo Dinámico de Conversión y Atribución de Canales

### Izquierda — Embudo Dinámico (Trapezoides SVG)
- Representa visualmente dónde se estrecha el embudo desde la captación hasta la inscripción.
- **Píldoras rápidas (`Todos`, `Pregrado Pauta Digital`, `Admisión EAD`):** sincronizadas con el filtro maestro del encabezado.
- **Cómo leer cada fila:** `Nombre de la fase` | `Trapezoide proporcional` | `Cantidad`, `% acumulado sobre el inicio` y `días promedio en esa etapa`.
- **Inspector interactivo:** al pasar el mouse sobre cualquier fase aparece abajo la **retención paso a paso** (`Paso anterior %`), clave para identificar **dónde está la fuga exacta**:
  - Caída fuerte entre **Etapa 1 y 2/3**: falta velocidad de atención inicial o automatización IA.
  - Caída fuerte entre **Contactado e Interesado/Propuesta**: revisar calidad del guion comercial y respuesta a objeciones.
  - Caída fuerte entre **Propuesta e Inscrito**: revisar fricciones en pago, documentos o seguimiento en Lamb Admisión.
- **Salidas fuera de ciclo (base de la tarjeta):**
  - `Próxima Convocatoria` (ámbar): leads recuperables para nutrición futura.
  - `Descartado / No califica` (gris): pérdida definitiva del ciclo.

### Derecha — Atribución de Canales
- **Donut central:** participación porcentual y tasa de conversión de `Pauta Digital` (azul marino) vs `Orgánico` (verde esmeralda).
- **Barras horizontales por canal:** ordenadas por tasa real de conversión (`% conv.`) para distinguir canales de **volumen** (muchos leads, menor conversión) frente a canales de **alta intención** (como Google Search o Eventos).

---

## 7. Tiempo de Respuesta por Turno, Ranking de Asesores y Explorador Académico

### Izquierda — Tiempo de Respuesta por Turno vs. Meta (15 min)
- Compara el promedio real de primera respuesta en los 3 turnos (`Mañana 08–13h`, `Tarde 13–18h`, `Noche 18–22h` en hora Lima) contra la **línea punteada verde de Meta 15m**.
- **Colores:** Verde (`≤ 15 min`, cumple SLA), Ámbar (excede meta en mañana/tarde), Coral (excede meta en turno noche).
- **Nota metodológica:** excluye ediciones masivas posteriores a 12h para evitar distorsiones por cargas históricas.

### Derecha — Ranking de Capacidad y Conversión por Asesor
- Lista scrolleable con todos los asesores activos reales mostrando: `leads activos`, `1ra respuesta`, `cumplimiento de cadencia 24/36/72h`, `% inscripción` y semáforo de carga:
  - **Disponible (azul):** `< 32` leads activos (puede recibir reasignación).
  - **Carga Óptima (verde):** `32 – 45` leads activos.
  - **Saturado (coral):** `> 45` leads activos (riesgo de pérdida de leads).
- **Interacción:** haz clic en cualquier asesor para filtrar todo el tablero a su cartera individual.

### Inferior — Explorador Académico (`Por Campus`, `Por Facultad`, `Por Carrera`)
- Compara visualmente volumen (`Pauta` vs `Orgánico`), cantidad de inscritos y tasa de conversión por unidad académica. Útil para directores de campus o decanos que revisan su facultad específica.

---

## 8. Inversión Publicitaria y Eficiencia de Pauta (Meta Ads USD)

Cruza el gasto real de **Meta Ads Manager (en USD `$`)** con los leads efectivamente captados en **Conecta CRM**.

### 4 KPIs de Medios
1. **Monto Gastado Meta Ads (`$ USD`):** suma real invertida en las campañas activas del filtro actual + presupuesto diario comprometido (`$/día`).
2. **Impresiones y Alcance:** volumen total de exhibiciones, personas únicas alcanzadas y **CPM promedio** (costo por cada 1,000 impresiones).
3. **CPL Real (Gasto / Leads CRM):** costo efectivo de cada lead que **realmente llegó al CRM** (`Monto gastado ÷ Leads CRM`).
   - *Tip gerencial:* compáralo siempre contra el **CPL Meta**. Si el CPL Real CRM es mucho mayor al CPL Meta, existe pérdida técnica (formularios incompletos, duplicados o fallas de webhook).
4. **Google Search · Brand AON:** muestra los leads reales captados por `search_brand_aon_2027` y señala si aún falta cargar su inversión USD.

### Detalle por Campaña + Eficiencia (CPL y Frecuencia)
- **Tarjetas izquierda:** clic en cualquier campaña para aislar todo el tablero a esa pauta. Muestra gasto, presupuesto diario, impresiones, alcance, frecuencia, CPM, leads CRM y CPL Meta.
- **Barras derecha (`CPL` y `Frecuencia`):**
  - **Frecuencia `< 3.5x`:** audiencia fresca.
  - **Frecuencia `3.5x – 6.0x`:** zona de vigilancia; preparar nuevos anuncios.
  - **Frecuencia `> 6.0x` (ej. Juliaca ~9x / Tarapoto ~9x):** **fatiga creativa severa** — las mismas personas ven el mismo anuncio repetidamente, encareciendo el CPL. Requiere renovar creativos o abrir segmentación.

---

## 9. Centro de Control: Desempeño y Planificación de Capacidad

Pensado para el jefe comercial o coordinador de admisión que gestiona turnos y reasignaciones:

- **4 KPIs de control:**
  1. `Carga Promedio / Asesor` (rango saludable: `35 – 45` leads activos).
  2. `Cumplimiento SLA < 15m` (meta gerencial: `≥ 85%`).
  3. `Cadencia 24h / 36h / 72h` (% de leads con seguimiento a tiempo).
  4. `Brecha Turno Noche (18–22h)` (asesores faltantes para bajar la respuesta nocturna a ≤ 15 min).
- **Simulador de Rebalanceo Automático (izquierda):** el botón `Simular Rebalanceo Automático` modela en vivo qué ocurriría si los leads excedentes de asesores saturados se redistribuyeran equitativamente hacia asesores disponibles *(es una simulación visual; no modifica registros en Supabase)*.
- **Planificador de Dotación por Turno (derecha):** permite alternar entre `Escenario Actual` y `Plan +2 Turno Noche` para proyectar el impacto en SLA y tiempo de respuesta antes de aprobar horas extra o nuevos turnos.

---

## 10. Rutina Recomendada de Lectura Gerencial

| Frecuencia | Tiempo | Apartados a revisar | Pregunta clave que responde |
|---|---|---|---|
| **Diaria (09:00 y 17:00)** | 3 min | Filtro `Hoy` / `Ayer` + **KPIs 1–3** + **Explorador de Leads** + **Turnos** | *¿Se está acumulando cola > 15m hoy? ¿Qué asesor necesita apoyo inmediato?* |
| **Semanal (Comité Marketing)** | 15 min | Filtro `Últimos 7 días` + **Campañas UTM** + **Inversión Meta Ads USD** + **Términos Search** | *¿Qué campaña tiene CPL muy alto o frecuencia > 6x? ¿Dónde reasignar presupuesto?* |
| **Quincenal / Cierre (Dirección)** | 20 min | Filtro `Convocatoria Vigente` + **Avance de Metas** + **Embudo Dinámico** + **Descartes** + **Centro de Control** | *¿Llegamos a la meta de inscritos por campus? ¿Dónde está la fuga principal del embudo?* |
