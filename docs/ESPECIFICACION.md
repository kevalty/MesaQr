# CLAUDE.md · Fideliza Mesa (demo de venta)

Pedido en la mesa por QR, caja, cocina, pagos como se paga en Ecuador, sellos y domicilios.
"Fideliza Mesa" es un nombre provisional: vive en un solo archivo (`src/config/marca.ts`).

- **Dueño del proyecto:** Keval (Kevin Bedón), Riobamba, Ecuador.
- **Objetivo:** que un dueño de restaurante, tras 5 minutos de demo en sus propias manos, **acepte un piloto**.
- **Calidad exigida:** acabado de producto final. "Es una demo" no justifica errores, pantallas vacías, botones muertos ni atajos de seguridad.
- **Idioma:** interfaz en español de Ecuador (tuteo neutro). Código con nombres de dominio en español sin tildes (`pedidos`, `mesas`, `comprobantes`).

## Índice

1. Cómo trabajar (léelo siempre)
2. Comandos y estructura
3. Estado actual y decisiones
4. Producto y alcance
5. Diseño
6. Pantallas y flujos
7. Reglas de negocio
8. Datos
9. Arquitectura y tiempo real
10. Seguridad y privacidad
11. Calidad: rendimiento, accesibilidad, errores, pruebas
12. Datos de demostración
13. Fases con checklist
14. Criterios de "demo perfecta" y guion de venta
15. Referencias

---

## 1. Cómo trabajar

### 1.1 Primera sesión (obligatorio, en este orden)

1. Lee este archivo completo una vez.
2. Cópialo **sin cambios** a `docs/ESPECIFICACION.md` (`mkdir -p docs && cp CLAUDE.md docs/ESPECIFICACION.md`).
3. Reduce `CLAUDE.md` a menos de 200 líneas: conserva las secciones 1, 2 y 3, las reglas de oro y una tabla "fase → secciones de `docs/ESPECIFICACION.md` que debes leer". No uses `@imports` para la especificación: se cargarían siempre. Menciona la ruta y léela por secciones.
4. Haz un inventario de herramientas instaladas (1.4).
5. Presenta el plan de la Fase 0 y espera aprobación antes de programar.

### 1.2 Ciclo por fase

1. Lee las secciones de la fase. Planifica (modo plan) y muestra el plan.
2. Escribe primero las pruebas de reglas de negocio y de seguridad de esa fase.
3. Implementa en cortes verticales pequeños que se puedan ver funcionando.
4. Verifica: `pnpm check` en verde, prueba en navegador a 360 px y en escritorio, capturas en `docs/capturas/`.
5. Critica tu propio diseño contra la sección 5 y corrige.
6. Actualiza la sección 3 y haz commit.
7. Detente y reporta: qué quedó, qué falta, qué decisión necesitas.

### 1.3 Reglas de oro

- **Nunca** confíes en precios, totales, roles, `local_id` ni estados enviados por el navegador.
- **Nunca** expongas `SUPABASE_SECRET_KEY`. Nada secreto lleva `NEXT_PUBLIC_`.
- Toda tabla nueva: migración con RLS activada, políticas, `GRANT` explícito y prueba.
- Todo dinero en **centavos enteros**. Nada de `float`.
- Nada simulado se presenta como real: usa la etiqueta visible **"Simulado en la demo"**.
- Ningún botón sin función. Si algo no está hecho, no aparece.
- Verifica versiones y APIs en la documentación oficial antes de usarlas. No escribas APIs de memoria.
- Pregunta antes de: borrar datos o archivos, cambiar el esquema ya publicado, desplegar, agregar un servicio de pago o una dependencia grande.
- Commits pequeños en formato `tipo(ambito): descripcion`. Nunca subas `.env*`.

### 1.4 Herramientas de Claude Code

- **Graphify** (esperado: `safishamsi/graphify`): verifica instalación y origen, lee su documentación actual, inclúyele código y esquema SQL, y consúltalo antes de refactorizar.
- **Ponytail** (esperado: `DietrichGebert/ponytail`): úsalo en código de funcionalidad. Corre su revisión antes de cerrar cada fase. Cada atajo marcado debe decir cómo mejorarlo.
- **Prioridad si chocan:** secciones 7 a 11 (negocio, datos, arquitectura, seguridad, calidad) mandan sobre Ponytail.
- **Otros agentes, skills y plugins:** descúbrelos, anota abajo nombre, uso y cuándo invocarlos. Usa el especializado cuando encaje (diseño de interfaz, revisión de seguridad, base de datos, pruebas). No inventes herramientas que no estén.

```
Inventario (completar en la primera sesión)
- nombre · para qué · cuándo
```

---

## 2. Comandos y estructura

### 2.1 Stack

| Área | Elección | Nota |
| --- | --- | --- |
| Framework | Next.js 16, App Router, React 19 | Usa el último parche. Como mínimo 16.4.6; revisa avisos de seguridad |
| Lenguaje | TypeScript `strict` | Sin `any` sin justificar |
| Paquetes | pnpm, Node LTS que exija Next | Fija versiones en `.nvmrc` y `packageManager` |
| Estilos | Tailwind CSS v4 | Tokens en CSS con `@theme` |
| Componentes | shadcn/ui (base por defecto: Base UI) | Personalízalos: no deben parecer plantilla |
| Movimiento | Motion (`motion/react`) | Solo lo descrito en 5.6 |
| Validación | Zod | En toda entrada del servidor |
| Backend | Supabase: Postgres, Auth, Realtime, Storage | Claves `sb_publishable_` y `sb_secret_` |
| Local | Supabase CLI + Docker | Migraciones versionadas |
| Pruebas | Vitest, Playwright, pgTAP (`supabase test db`), axe | |
| Despliegue | Vercel | Hobby es solo uso no comercial: una demo de venta es comercial, usa Pro |

Versiones publicadas en npm al 26-nov-2026: `next` 16.4.6, `tailwindcss` 4.3.5, `shadcn` 4.23.1, `motion` 14.14.0, `@base-ui/react` 1.9.0. Comprueba las vigentes.

No agregues ORM, gestor de estado global ni librería de gráficas sin justificarlo.

### 2.2 Comandos que debes crear

```bash
pnpm dev              # app local
pnpm check            # lint + tipos + unitarias
pnpm test:db          # pgTAP: RLS y funciones
pnpm test:e2e         # Playwright
pnpm db:reset         # migraciones + semilla
pnpm demo:crear --menu menus/<local>.json   # crea un local de demo para un prospecto
pnpm demo:reset --local <slug>              # estado inicial limpio en < 30 s
pnpm build && pnpm start
```

### 2.3 Estructura

```
src/
  app/
    (cliente)/m/[local]/[token]/         menú, carrito, pago, estado
    (cliente)/domicilios/[local]/
    (equipo)/caja/  cocina/  mesero/  panel/
    demo/                                 centro de presentación
  features/<dominio>/                     componentes, acciones, esquemas Zod
  server/dal/                             único lugar con acceso a datos (server-only)
  lib/                                    dinero, iva, identificacion-ec, fechas
  config/marca.ts
supabase/migrations/  seed.sql  tests/
menus/                                    JSON por prospecto
scripts/
docs/
```

---

## 3. Estado actual y decisiones

**Estado:** repositorio vacío. Siguiente paso: primera sesión (1.1) y Fase 0.

_(Actualiza al cerrar cada sesión: hecho, siguiente, bloqueado.)_

### Registro de decisiones

- 2026-11-26 · Primero demo, luego piloto. La demo funciona entre varios celulares con datos reales de prueba.
- 2026-11-26 · El comprobante se sube dentro de la app, unido al pedido. WhatsApp es respaldo. La foto nunca aprueba un pago.
- 2026-11-26 · Dos modos de cobro: `paga_antes` y `cuenta_abierta`.
- 2026-11-26 · La app **no emite facturas**: entrega los datos a caja.
- 2026-11-26 · Wallet, chatbot de WhatsApp y Deuna automático van simulados y etiquetados.

### Preguntas abiertas (pregunta cuando bloqueen)

- Nombre definitivo y dominio.
- Primer restaurante prospecto, su menú y sus fotos.
- Fecha de la primera reunión.
- Número de WhatsApp para el respaldo de comprobantes.

---

## 4. Producto y alcance

### 4.1 Personas y su momento

| Persona | Contexto | Qué necesita sentir |
| --- | --- | --- |
| Comensal | Celular de gama media, datos lentos, con hambre | "Pedí en un minuto sin instalar nada" |
| Cajero | De pie, interrumpido, hora pico | "Veo qué cobrar y confirmo con un toque" |
| Cocina | Pantalla a 1–2 m, manos ocupadas | "Leo de lejos qué sigue" |
| Mesero | Celular propio | "Pido por el cliente igual de rápido" |
| Dueño (quien compra) | Escéptico, poco tiempo | "Esto me ordena el local y trae clientes de vuelta" |

### 4.2 Alcance

| Módulo | En la demo | Nivel |
| --- | --- | --- |
| Menú y pedido por mesa | Real | P0 |
| Caja en tiempo real | Real | P0 |
| Cocina en tiempo real | Real | P0 |
| Efectivo y tarjeta en mostrador | Real (registro manual) | P0 |
| Transferencia con comprobante | Real (subida y revisión); cuenta bancaria ficticia | P0 |
| Datos de factura + QR para caja | Real; no emite factura | P0 |
| Sellos de fidelidad | Sellos reales en la base; tarjeta Wallet **simulada** | P0 |
| Centro de demo, reinicio y guion | Real | P0 |
| Cargar el menú de un prospecto | Real (JSON) | P0 |
| Modo mesero | Real | P1 |
| Panel del dueño | Real; métricas históricas con **datos de ejemplo** | P1 |
| Domicilios por chat | Chat **simulado**; el pedido sí llega a caja | P1 |
| Deuna automático | Botón "Simular aviso del banco", **etiquetado** | P1 |

**Fuera de alcance:** editar ítems de un pedido ya enviado (se anula y se repite), unir o dividir cuentas, cobros con tarjeta en línea, facturación electrónica, WhatsApp Cloud API, pases reales de Apple/Google, impresora térmica, inventario, multi-sucursal, apps nativas, pedidos sin conexión.

Termina todo P0 con calidad final antes de empezar P1.

---

## 5. Diseño

### 5.1 Concepto: "la comanda y el sello"

El mundo real de un local es la **comanda** de papel y el **sello**. El pedido es una comanda que viaja del celular a caja y a cocina, y conserva la misma identidad visual en las tres pantallas. El sello marca los dos momentos que importan: **pago confirmado** y **visita premiada**.

- Elemento memorable (único): la `<Comanda>` con borde perforado y el `<Sello>` que cae sobre ella.
- Todo lo demás es sobrio.
- El código de pedido es grande y fácil de decir en voz alta (ej. `A-27`).

Prohibido: degradados decorativos, tarjetas idénticas con la misma sombra, etiquetas en mayúsculas sobre cada título, texto de relleno, emojis como iconos, aspecto de panel SaaS genérico.

### 5.2 Color

Marca del producto (equipo y centro de demo). Contrastes calculados sobre la fórmula WCAG:

| Token | Hex | Uso | Contraste verificado |
| --- | --- | --- | --- |
| `--tinta` | `#17233C` | Texto | 14,46 sobre papel |
| `--tinta-suave` | `#4A5670` | Texto secundario | 6,80 sobre papel |
| `--papel` | `#F4F6FA` | Fondo (blanco frío) | |
| `--superficie` | `#FFFFFF` | Comandas, hojas | |
| `--sello` | `#3B35C4` | Acción principal y sellos | blanco encima 8,43 |
| `--maiz` | `#F2B705` | Destacados, nunca como texto sobre claro | tinta encima 8,61 |
| `--borde` | `#7C879E` | Bordes de controles | 3,61 sobre blanco |
| `--listo` | `#0F7A4D` | Éxito | blanco encima 5,37 |
| `--aviso` | `#9A4D07` | Atención | blanco encima 6,11 |
| `--atraso` | `#B42318` | Error y atraso | blanco encima 6,57 |

Cocina (oscuro): fondo `#10192C`, tarjeta `#1B2742`, texto `#F4F6FA` (13,71), secundario `#B7C1D6` (8,20), listo `#5BD6A0`, aviso `#FFC24B`, atraso `#FF8A80` (6,50).

**Tema por restaurante** (solo pantallas del cliente): `color_primario`, `color_acento`, logo y portada. Ejemplos: Brasa Andina `#A8261B` + maíz; Café Páramo `#1F5C46` + maíz. Calcula en el servidor el color de texto y **rechaza** combinaciones con contraste menor a 4,5:1.

### 5.3 Tipografía

- **Bricolage Grotesque**: nombre del local, categorías, precios destacados, número de mesa y código de pedido.
- **Atkinson Hyperlegible Next**: interfaz y texto, por legibilidad en celulares modestos y en cocina.
- Carga con `next/font/google` (autohospedadas, subconjunto latino). Ambas tienen cifras tabulares: usa `font-variant-numeric: tabular-nums` en precios, códigos y cronómetros.

Escala (rem): 0,8125 · 0,9375 · 1,0625 (base) · 1,25 · 1,5 · 2 · 2,75. Cocina: ítem mínimo 1,375 rem, código 2,5 rem. Nunca menos de 16 px en campos (evita zoom en iOS).

### 5.4 Espacio, forma e iconos

- Rejilla de 4 px. Radios con jerarquía: controles 10 px, hojas 20 px arriba, comanda 4 px + perforado, chips en píldora.
- Sombra solo en lo que flota (barra de carrito, hojas, toasts).
- Iconos: una sola familia (Lucide), siempre con texto en acciones importantes.
- Objetivo táctil propio: **mínimo 44×44 px** (el mínimo AA es 24×24). En cocina, 64 px.

### 5.5 Disposición

```
CLIENTE · menú (360 px)        CLIENTE · estado
┌──────────────────────┐       ┌──────────────────────┐
│ Brasa Andina  Mesa 4 │       │ ‹ Menú        Mesa 4 │
│ [Buscar un plato   ] │       │ ┌╌╌╌╌ comanda ╌╌╌╌┐  │
│ Pedidos·Burgers·Beb… │fija   │  A-27     [PAGADO]   │
│ Hamburguesas         │       │  2 Clásica     9,00  │
│ ┌──────────────┬───┐ │       │  1 Limonada    1,75  │
│ │ Clásica      │img│ │       │  Total        10,75  │
│ │ 1 línea desc.│ + │ │       │ └╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┘   │
│ │ $4,50        │   │ │       │ ●Recibido ●Pagado    │
│ └──────────────┴───┘ │       │ ◐En preparación ○Listo│
│ [Ver pedido 2 · $9,00]│      │ [Pedir algo más]     │
└──────────────────────┘       │ [Llamar al mesero]   │
                               └──────────────────────┘
CAJA (tablet horizontal)
┌ Por cobrar (3) ┬ En cocina (4) ┬ Listos (1) ┬ Detalle ──────┐
│ comanda        │ comanda       │ comanda    │ ítems, pago,  │
│ mesa, total,   │ cronómetro    │ [Entregado]│ comprobante,  │
│ método         │               │            │ [Confirmar]   │
└────────────────┴───────────────┴────────────┴───────────────┘
En celular, caja usa pestañas y el detalle ocupa la pantalla.

COCINA (oscuro): rejilla de comandas, la más antigua primero,
cabecera con mesa + código + cronómetro, un botón grande al pie.
```

Texto alineado a la izquierda; precios alineados a la derecha en comandas.

### 5.6 Movimiento (solo estos)

1. Plato → barra de carrito: confirmación breve (≤ 250 ms).
2. Hojas inferiores: entrada y arrastre, siempre con botón de cerrar.
3. **Sello:** cae, escala 1,15 → 1, leve giro, 350 ms. Es el momento protagonista.
4. Comanda nueva en caja y cocina: entra y se resalta una vez.
5. Avance del estado del pedido.

Respeta `prefers-reduced-motion`: sin desplazamientos ni giros. Vibración corta solo donde exista y tras un gesto.

### 5.7 Texto de interfaz

- El botón dice lo que pasa y el aviso lo repite: "Enviar pedido" → "Pedido enviado".
- Errores: qué pasó y qué hacer. "No se subió la foto. Revisa tu conexión y toca Reintentar."
- Vacíos con salida: "Aún no hay pedidos. Escanea una mesa para probar."
- Dinero: `$4,50` con `Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })`. Prueba el resultado y usa un solo formateador.
- Hora local `America/Guayaquil`.

### 5.8 Patrones de UX obligatorios

- Sin registro ni descarga. El teléfono solo se pide para sellos o domicilio.
- Categorías fijas arriba que muestran dónde estás; buscador; volver nunca pierde el carrito ni la posición.
- Filtros y etiquetas de dieta (vegetariano, picante, alérgenos declarados por el local) visibles en la ficha.
- Opciones descritas en la ficha; las obligatorias marcadas y el botón explica qué falta.
- Total final siempre visible; ningún cargo aparece por sorpresa.
- **Pedir otra vez** desde el estado y el historial de la mesa.
- Máximo 4 pasos: menú → plato → pedido → pago.
- Acciones principales en el tercio inferior.

---

## 6. Pantallas y flujos

Cada pantalla debe tener: carga (esqueleto), vacío, error con reintento, sin conexión y éxito.

### 6.1 Cliente `/m/[local]/[token]`

El `token` es opaco; el número de mesa sale de la base.

1. **Bienvenida dentro del menú** (sin pantalla intermedia): logo, mesa, estado abierto/cerrado, wifi con "copiar clave".
2. **Menú:** "Lo más pedido", categorías por horario, agotados atenuados al final.
3. **Ficha (hoja inferior):** foto, descripción, etiquetas, modificadores, nota (máx. 140), cantidad, "Agregar · $5,25". Sugerencia de un adicional.
4. **Pedido:** editar y quitar con "Deshacer", sugerencias (máx. 2), total con desglose de IVA.
5. **Confirmar:** nombre (obligatorio), método de pago, "Necesito factura", teléfono opcional para sellos y, aparte, casilla de promociones **desmarcada**. En `cuenta_abierta` solo pide el nombre: método y factura se eligen en "Pedir la cuenta".
6. **Según método:**
   - Efectivo: "Acércate a caja con el código A-27". Campo opcional "¿Con cuánto pagas?".
   - Tarjeta: "Acércate a caja con el código A-27".
   - Transferencia: datos ficticios con botón copiar, subir foto (cámara o galería), vista previa, reintento, botón "Usar comprobante de ejemplo" (imagen que dice claramente EJEMPLO, sin imitar ningún banco), y enlace secundario a WhatsApp con el código escrito. El ejemplo se genera con código y hora del pedido, para no disparar la alerta de duplicado.
   - Deuna (P1): QR de demostración + "Simular aviso del banco", etiquetado.
7. **Estado:** comanda viva, línea de estados, "Pedir algo más", "Llamar al mesero", "Pedir la cuenta".
8. **Factura:** QR del pedido + código corto + "Muéstralo en caja". Texto **"Este comprobante no es una factura"**. También se puede pedir desde el estado mientras caja no la haya marcado.
9. **Sello:** al confirmarse el pago, tarjeta con sellos (ej. 3 de 8), animación y "Agregar a mi Wallet" → hoja "Simulado en la demo: en el piloto se guarda en Apple o Google Wallet".

### 6.2 Caja `/caja`

- Columnas Por cobrar / En cocina / Listos; contador y sonido (botón "Activar sonido").
- Detalle: ítems, notas, método, vuelto calculado en efectivo.
- Comprobante: visor con zoom, monto esperado grande, alerta **"Esta imagen ya se usó en otro pedido"**, lista de verificación "Vi el dinero en la cuenta" obligatoria antes de confirmar, "Rechazar" con motivo que el cliente ve.
- Confirmar pago → sello "Pagado" → pasa a cocina. Deshacer disponible 10 s solo si cocina no lo tomó.
- Anular: motivo obligatorio.
- Avisos de mesa (mesero, cuenta) con "Atendido".
- **Escanear factura:** cámara o código escrito → ficha con ítems, subtotal, IVA, total, identificación, nombre, correo; copiar campo por campo y "Copiar todo"; "Marcar facturado".
- Mapa de mesas: libre, pidiendo, por cobrar, pagada; cerrar sesión de mesa.
- Cierre del día por método y por usuario.

### 6.3 Cocina `/cocina`

- Orden por antigüedad. Cronómetro por comanda: normal < 8 min, aviso 8–14, atraso ≥ 15 (configurable). Color **más** icono y texto.
- Modificadores y notas destacados; alérgenos con marca propia.
- Toque: Empezar → Listo. "Deshacer" 8 s.
- Vista "Total por preparar" (cuántas de cada cosa).
- Pantalla encendida (Wake Lock con respaldo si no existe), sonido activable, indicador de conexión siempre visible, pantalla completa, instalable.
- Sin precios.

### 6.4 Mesero `/mesero` (P1)

Mapa de mesas, pedir por una mesa con el mismo menú, aprobar rondas en cuenta abierta, atender avisos.

### 6.5 Panel `/panel` (P1)

Agotado en un toque (se refleja al instante), editar precio y foto, modo de cobro, datos de pago, IVA, propina, wifi, tema con vista previa, **hoja imprimible de QR** por mesa (número grande + dominio visible), métricas con aviso "Datos de ejemplo": ventas, ticket promedio, más pedidos, horas pico, métodos de pago, clientes que vuelven.

### 6.6 Domicilios `/domicilios/[local]` (P1)

Chat simulado con botones y reglas, sin IA: saludo → teléfono → nombre → menú (enlace al carrito) → ubicación (pin o texto + referencia) → costo por zona y horario → pago (efectivo con cuánto, transferencia, tarjeta si hay datáfono) → factura → resumen → confirmar. El pedido aparece en caja como "Domicilio". Permite volver y corregir cualquier paso. Cartel fijo "Demostración". No imites la interfaz ni el logo de WhatsApp.

### 6.7 Centro de demo `/demo`

Protegido con código. Contiene: QR grande de la Mesa 4, QR o enlaces para Caja y Cocina en otros equipos (un navegador mantiene una sola identidad: cada rol va en un equipo o perfil distinto), teléfono de prueba con 7 de 8 sellos, accesos a mesero, panel y domicilios, **guion** paso a paso, selector de modo de cobro, "Reiniciar demo" (con confirmación), indicador "Todo conectado" que comprueba base y tiempo real, y la lista de qué es real y qué es simulado.

---

## 7. Reglas de negocio

### 7.1 Estados (separados)

`estado_pedido`: `enviado → confirmado → en_preparacion → listo → entregado` · `anulado`
`estado_pago`: `pendiente → en_revision → pagado` · `rechazado → pendiente|en_revision`

| Transición | Quién | Condición |
| --- | --- | --- |
| crear → `enviado` | Cliente o mesero | Local abierto y sesión de mesa válida (domicilio: sesión anónima) |
| pago → `en_revision` | Cliente | Comprobante subido |
| pago → `pagado` | Cajero | Verificación marcada |
| `enviado` → `confirmado` | Sistema al pagar (`paga_antes`) | Pago `pagado` |
| `enviado` → `confirmado` | Mesero o cajero (`cuenta_abierta`) | Aprobación |
| `confirmado` → `en_preparacion` → `listo` | Cocina | |
| `listo` → `entregado` | Caja o mesero | |
| → `anulado` | Cajero o admin | Motivo; si ya pagó, registrar devolución manual |

Un **pago** cubre un pedido (`paga_antes`) o todos los pedidos no anulados de la sesión de mesa (`cuenta_abierta`). En domicilios, caja despacha un pedido `listo` y el cliente ve "En camino".

Las transiciones se aplican **solo** con funciones de base de datos que validan estado actual, rol y local. Actualización condicional: si dos cajeros confirman a la vez, el segundo ve "Ya lo confirmó <nombre>".

### 7.2 Precios e impuestos

- El menú muestra **precios finales con IVA**.
- IVA configurable en puntos básicos (inicial 1500 = 15 %; confirma la tarifa vigente). `base = round(total * 10000 / (10000 + iva_bps))`, `iva = total - base`, sobre el total para no acumular redondeos.
- Cada ítem guarda copia de nombre, precio y modificadores del momento.
- Si un precio cambió o algo se agotó antes de enviar: no se envía; se muestra el cambio y se pide confirmar.
- Propina o servicio: apagado por defecto, visible antes de confirmar.

### 7.3 Factura

- Campos: tipo (cédula, RUC, pasaporte), número, razón social, correo, dirección opcional.
- Cédula: 10 dígitos y dígito verificador módulo 10. RUC: 13 dígitos (no todos los tipos usan la misma verificación; confírmala). Si el dígito verificador no cuadra, **advierte** y permite que caja revise; no bloquees casos legítimos.
- Tope de consumidor final configurable (inicial USD 50). Si el total lo supera, los datos son obligatorios.
- QR de factura: contiene un código opaco de un solo local, **sin datos personales**. Caja necesita sesión para ver la ficha.

### 7.4 Sellos

- 1 sello por pago confirmado, con consumo mínimo y tope diario configurables (inicial 1 por día; sin tope en locales `es_demo`).
- Lo otorga la base al pasar a `pagado`; anular revierte. Nunca desde el cliente.
- Cliente identificado por teléfono dentro de cada local, solo con consentimiento. Registra los sellos en un libro de movimientos que no se edita.

---

## 8. Datos

Todas las tablas del negocio llevan `id uuid`, `local_id`, `creado_en`.

| Tabla | Campos clave |
| --- | --- |
| `locales` | slug único, nombre, tema, modo_cobro, iva_bps, tope_consumidor_final, abierto, es_demo |
| `miembros` | user_id, local_id, rol (`admin`,`cajero`,`cocina`,`mesero`) |
| `mesas` | numero, token_hash único, activa |
| `sesiones_mesa` | mesa_id, estado, codigo opcional, expira_en |
| `participantes` | sesion_id, user_id (anónimo), nombre |
| `categorias` | nombre, orden, horario |
| `productos` | categoria_id, nombre, descripcion, precio_centavos, foto, etiquetas, disponible, orden |
| `grupos_modificadores`, `modificadores` | min, max, obligatorio, extra_centavos |
| `pedidos` | codigo_corto, sesion_id (nulo en domicilio), creado_por, canal (`mesa`,`mesero`,`domicilio`), estados, totales, version, clave_idempotencia única |
| `pedido_items` | copia de nombre y precio, cantidad, modificadores jsonb, nota |
| `pagos`, `pago_pedidos` | sesion_id, metodo, monto, estado, confirmado_por; pedidos que cubre |
| `comprobantes` | pago_id, ruta, sha256, bytes, subido_por |
| `datos_factura` | pago_id, campos 7.3, codigo_qr, facturado_en |
| `avisos` | sesion_id, tipo, atendido_por |
| `clientes` | telefono, nombre, consentimiento_promos, consentido_en |
| `tarjetas`, `movimientos_sellos` | saldo derivado de movimientos |
| `domicilios` | pedido_id, direccion, referencia, lat/lng, zona, envio_centavos, despachado_en |
| `eventos` | actor, accion, entidad, antes/después (solo inserción) |
| `limites` | clave, ventana, conteo (limitación de uso) |

Reglas: claves foráneas compuestas con `local_id` donde evite cruces entre locales; `check` de montos ≥ 0 y cantidades 1–50; índices en `local_id`, estado y columnas usadas por políticas; tipos TypeScript generados (`supabase gen types`).

---

## 9. Arquitectura y tiempo real

### 9.1 Flujo de datos

```
Navegador ─ Server Action (Zod) ─ DAL (server-only, autoriza) ─ función SQL ─ Postgres
Postgres ─ disparador ─ Realtime Broadcast (canal privado) ─ Navegador ─ vuelve a leer
```

- Acceso a datos **solo** en `server/dal`. Las acciones son delgadas. Devuelven DTO mínimos, nunca filas completas.
- Escrituras con el JWT del usuario para que RLS y las funciones apliquen. La clave secreta solo en: semilla, reinicio y purga de la demo, y registro del hash de comprobantes; siempre en el servidor y después de autorizar.
- Toda función concedida a `authenticated` puede llamarse directo desde la Data API, sin pasar por tu servidor: debe validar permisos, datos y límites de uso **por sí misma**. Las que reciben valores calculados en el servidor (como `sha256`) se conceden solo a `service_role`.
- Funciones principales: `unirse_mesa`, `crear_pedido`, `registrar_comprobante`, `confirmar_pago`, `rechazar_pago`, `avanzar_pedido`, `anular_pedido`, `crear_aviso`, `guardar_factura`.
- Toda función `security definer`: `set search_path = ''`, nombres calificados, validación de `auth.uid()` y local, `revoke execute ... from public, anon`, `grant` solo al rol necesario. Si puede ser `security invoker`, prefiérelo.

### 9.2 Sesiones

- **Comensal:** `signInAnonymously()` recién al agregar el primer plato, con Turnstile. Reutiliza la sesión.
- El límite por defecto de altas anónimas es **30 por hora por IP**, y todo el wifi del local comparte IP: súbelo en el panel, mide y muestra un mensaje claro si se alcanza.
- Los usuarios anónimos usan el rol `authenticated`: **ninguna** política puede permitir algo solo por estar autenticado. Exige pertenencia (`participantes` o `miembros`).
- Con CAPTCHA activo en Supabase Auth, el inicio con contraseña también lo exige: envía el token en el acceso del equipo y en la entrada por rol. En local y CI usa las claves de prueba de Turnstile.
- **Equipo:** correo y contraseña con `@supabase/ssr` y cookies. En locales `es_demo`, el centro de demo ofrece entrar por rol mediante una acción del servidor, solo tras validar el código de demo.

### 9.3 Realtime

- Broadcast desde la base, **canales privados**: `local:{id}:caja`, `local:{id}:cocina`, `pedido:{id}`, `menu:{local_id}`.
- Desactiva "Allow public access" en Realtime. Cliente con `config: { private: true }`.
- Políticas `select` en `realtime.messages` con `realtime.topic()` y pertenencia (`menu:{local_id}` admite lectura de `anon` si el local está activo). No hagas `ALTER TABLE` en ese esquema. Los clientes no publican: no des política `insert`.
- Mensaje mínimo (id, estado, versión), sin datos personales. Al recibirlo, el cliente vuelve a leer.
- Las políticas quedan en caché mientras dura la conexión: JWT de vida corta.
- Resiliencia: releer al reconectar y al volver a la pestaña; sondeo cada 15 s si el canal cae; indicador "Reconectando…".
- Meta: de enviar a verse en caja en menos de 2 s con buena red.

### 9.4 Caché y PWA

- Datos de pedidos, pagos y personas: **sin caché compartida**. No uses `use cache` ni `unstable_cache` con datos de usuario o de un local privado.
- Menú público: puede cachearse por local con invalidación al editar.
- Manifest e iconos para caja y cocina. Service worker mínimo: recursos estáticos y página "sin conexión". Sin conexión no se envían pedidos y se dice claramente.

---

## 10. Seguridad y privacidad

### 10.1 Amenazas y defensas (cada una con prueba)

| Amenaza | Defensa |
| --- | --- |
| Cambiar precio o total | Cálculo en la base |
| Ver pedidos de otra mesa o local (IDOR) | RLS + autorización en DAL; ids no adivinables |
| Pedir desde casa con una foto del QR | Nada llega a cocina sin pago o aprobación; token rotable; código de mesa opcional; sesión expira |
| Adivinar mesas | Token aleatorio ≥ 128 bits; guarda su hash |
| Saturar con pedidos | Límite por usuario y mesa en la base y por IP en el borde; máx. de ítems; Turnstile |
| Doble envío | Clave de idempotencia |
| Comprobante falso, repetido o malicioso | Revisión humana en banco, hash duplicado, validación de tipo real y tamaño |
| Personal que anula y cobra | Roles, motivo, registro de eventos inmutable |
| Cliente suma sus propios sellos | Solo disparador de base |
| Fuga de claves | Revisión de variables; búsqueda de secretos en CI |
| XSS en notas y nombres | Sin `dangerouslySetInnerHTML`; longitudes; CSP |

### 10.2 Next.js

- Cada Server Action y Route Handler es una entrada pública: autentica, autoriza el recurso concreto, valida con Zod y limita uso **dentro**.
- `proxy.ts` solo para redirecciones optimistas y cabeceras; nunca es la única barrera.
- `import 'server-only'` en DAL; solo el DAL lee secretos de `process.env`.
- Valida `params` y `searchParams`. Sin mutaciones durante el renderizado.
- No amplíes `allowedOrigins` sin necesidad.

### 10.3 Supabase

- RLS en **todas** las tablas expuestas. Desde el 30-oct-2026 las tablas nuevas de `public` no se exponen a la Data API sin `GRANT`: escribe los `GRANT` mínimos en cada migración. Incluye `service_role` en las tablas que usen los scripts. Nunca `grant all` para "arreglar" un error 42501.
- `anon` solo puede leer menú y datos públicos de locales activos (vista con columnas permitidas).
- En políticas usa `(select auth.uid())` e indexa las columnas.
- Pruebas pgTAP por tabla: anónimo ajeno, comensal de otra mesa, personal de otro local y cada rol.
- Revisa los avisos de seguridad del panel (Advisors) antes de desplegar.
- Usa claves nuevas; las `anon` y `service_role` están en retirada.

### 10.4 Archivos

- En el navegador: redimensiona (lado mayor 1600 px) y recodifica a WebP o JPEG, lo que elimina metadatos. Máximo 5 MB.
- Sube directo a Storage (las Server Actions limitan el tamaño del cuerpo). Luego el servidor descarga el archivo, comprueba firma real y tamaño, calcula `sha256` y lo registra. Rechaza SVG y PDF.
- Bucket privado, ruta `{local}/{pedido}/{uuid}`; sube solo el dueño del pedido; caja ve con URL firmada de 60 s.

### 10.5 Cabeceras

CSP con nonce (sigue la guía actual de Next; un nonce obliga a renderizar en cada petición, mídelo contra el LCP; permite solo Supabase https/wss y Turnstile), HSTS, `X-Content-Type-Options: nosniff`, `frame-ancestors 'none'`, `Permissions-Policy` con cámara solo propia. En rutas `/m/*`: `Referrer-Policy: no-referrer` y `noindex`. No registres tokens en logs ni analítica.

### 10.6 Datos personales (LOPDP)

- Pide lo mínimo. Promociones: casilla separada, desmarcada, con fecha de consentimiento.
- Aviso de privacidad corto y enlazado antes de pedir teléfono o factura.
- En la demo: aviso "Usa datos de prueba" y borrado en cada reinicio; purga automática de comprobantes y datos personales a las 24 h (tarea programada protegida con `CRON_SECRET`; borra archivos con la API de Storage).
- Sin analítica de terceros en la demo. Logs sin nombres, teléfonos ni identificaciones.
- Deja `docs/privacidad-borrador.md` marcado como pendiente de revisión legal.

### 10.7 Variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=            # solo scripts y servidor
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=           # se configura también en Supabase Auth
DEMO_ACCESS_CODE=
DEMO_STAFF_PASSWORD=
CRON_SECRET=
```

Valídalas con Zod al arrancar. Entrega `.env.example` sin valores.

---

## 11. Calidad

### 11.1 Rendimiento (móvil, red lenta simulada)

- LCP ≤ 2,5 s · INP ≤ 200 ms · CLS ≤ 0,1.
- Meta propia: JavaScript inicial del menú ≤ 170 KB comprimido; mídelo y justifica excesos.
- Server Components por defecto; cliente solo donde haya interacción. Carga diferida de cámara, escáner, QR y chat.
- `next/image` con `sizes`, AVIF/WebP, proporción fija y color de reserva.

### 11.2 Accesibilidad (WCAG 2.2 AA)

- Contraste 4,5:1 texto, 3:1 texto grande y controles.
- Teclado completo, foco visible y nunca tapado por barras fijas.
- Hojas y diálogos con foco atrapado, Escape y retorno del foco.
- Nombres accesibles, `aria-live` para cambios de estado.
- Nada depende solo del color. Texto al 200 % sin cortes. Reflow a 320 px.
- axe sin violaciones graves; prueba manual con VoiceOver o TalkBack.

### 11.3 Casos difíciles que deben funcionar

Sin internet al enviar · recarga a mitad de pedido (carrito persiste, en `localStorage` con `try/catch`) · doble toque · plato agotado en el carrito · precio cambiado · sesión de mesa vencida · local cerrado · subida interrumpida · dos cajeros a la vez · Realtime caído · cámara denegada (código manual) · sonido bloqueado · Wake Lock no disponible · teclado tapando botones en iOS · nombre larguísimo · 40 comandas en cocina · dos comensales en la misma mesa.

### 11.4 Pruebas

- **Unitarias:** dinero, IVA, cédula, transiciones, horarios.
- **Base (pgTAP):** cada política y función, incluidos los intentos prohibidos.
- **E2E (Playwright, Chromium y WebKit móvil):** efectivo; tarjeta; transferencia aprobada; transferencia rechazada y reintento; factura; cuenta abierta; agotado en vivo; sello; domicilio; reinicio. Usa varios contextos a la vez: cliente, caja y cocina.
- **Carga:** 20 pedidos simultáneos sin pérdidas ni duplicados.
- **Dispositivos reales:** un Android modesto, un iPhone y una tablet.
- CI: `check`, `test:db`, `test:e2e`, `build`, auditoría de dependencias.
- Sin errores ni advertencias en consola.

---

## 12. Datos de demostración

Restaurantes **ficticios**. Si ya existe un negocio real con ese nombre en la zona, cámbialo.

**Brasa Andina** (principal, 12 mesas, `paga_antes`):

| Categoría | Productos y precio (USD) |
| --- | --- |
| Hamburguesas | Clásica 4,50 · Doble queso 6,25 · Andina con queso fresco 5,75 · De lenteja 4,75 |
| Parrilla | Costillas BBQ 8,90 · Pollo a la brasa 6,50 · Parrillada para dos 17,50 |
| Acompañantes | Papas fritas 1,75 · Yuca frita 2,00 · Ensalada 2,25 |
| Bebidas | Limonada 1,75 · Jugo de mora 2,00 · Gaseosa 1,25 · Agua 0,90 |
| Postres | Helado de paila 2,25 · Tres leches 2,75 |

Modificadores: término de la carne (obligatorio en carne de res), sin cebolla/tomate, extra queso +0,75, extra tocino +1,00, salsas (máx. 2). Marca 1 agotado y 3 "más pedidos".

**Café Páramo** (segundo tema, `cuenta_abierta`, 6 mesas): cafés, humitas, sánduches y postres (12 productos).

Semilla inicial de la demo: 2 pedidos en cocina, 1 listo, historial de ejemplo de 30 días generado y etiquetado, un cliente con 7 de 8 sellos para mostrar el premio.

**Fotos:** solo propias, del prospecto con permiso, o de bancos cuya licencia permita uso comercial; guárdalas en el repo y anota origen en `docs/creditos.md`. Mismo encuadre y luz. Sin foto: un marcador diseñado, nunca un hueco.

**Menú del prospecto:** `menus/ejemplo.json` con esquema Zod documentado (local, tema, categorías, productos, modificadores, mesas). El script valida, informa errores en español, crea el local con `es_demo = true` e imprime enlaces y hoja de QR. Crear una demo personalizada debe tomar menos de 15 minutos.

---

## 13. Fases

Cierra cada fase solo cuando cumpla su "Listo cuando".

### Fase 0 · Base
- [ ] Sección 1.1 completa
- [ ] Proyecto, TypeScript estricto, lint, formato, Vitest, Playwright, CI
- [ ] Supabase local, variables validadas, `.env.example`
- **Listo cuando:** `pnpm check` y `build` pasan en limpio.

### Fase 1 · Sistema de diseño
- [ ] Tokens, tipografías, tema por local con control de contraste
- [ ] Botón, campo, hoja, toast, chip, `Comanda`, `Sello`, esqueletos, estados vacíos y de error
- [ ] Página `/dev/diseno` (solo desarrollo) con todo en 360 px y escritorio
- **Listo cuando:** capturas revisadas, axe limpio y no parece una plantilla.

### Fase 2 · Datos y seguridad
- [ ] Migraciones, RLS, grants, funciones, disparadores, Storage
- [ ] Semilla y `demo:reset`
- [ ] Pruebas pgTAP de permisos y transiciones
- **Listo cuando:** cada intento prohibido de 10.1 falla en una prueba.

### Fase 3 · Cliente
- [ ] Unirse a mesa, menú, ficha, carrito, confirmación, idempotencia
- [ ] Estado en vivo y avisos
- **Listo cuando:** se pide en menos de 60 s en un celular real.

### Fase 4 · Caja y cocina
- [ ] Tableros en tiempo real, cobro, anulación, mesas
- [ ] Cocina con cronómetros, sonido, Wake Lock
- **Listo cuando:** el pedido cruza tres dispositivos en menos de 2 s y sobrevive a cortar y volver la red.

### Fase 5 · Transferencia, factura y sellos
- [ ] Subida, revisión, rechazo, duplicados
- [ ] Formulario, QR, escáner, cierre del día
- [ ] Sellos, premio, tarjeta simulada
- **Listo cuando:** pasan sus E2E.

### Fase 6 · Centro de demo y venta
- [ ] `/demo`, guion, indicador de salud, `demo:crear`
- [ ] Despliegue con dominio, hoja de QR impresa
- **Listo cuando:** alguien ajeno completa el recorrido sin ayuda.

### Fase 7 · P1
- [ ] Mesero, panel, domicilios, Deuna simulado

### Fase 8 · Endurecimiento
- [ ] Revisión de seguridad completa (usa el agente especializado si existe) y avisos de Supabase en cero críticos
- [ ] Rendimiento, accesibilidad, casos 11.3, dispositivos reales
- [ ] Revisión de textos y revisión visual pantalla por pantalla
- [ ] Ensayo general y plan B

Si hay fecha de reunión antes de terminar la Fase 7, adelanta la Fase 8 sobre lo P0.

---

## 14. "Demo perfecta"

### 14.1 Criterios de aceptación

- [ ] Funciona en 3 dispositivos a la vez, con wifi y con datos móviles.
- [ ] 10 recorridos seguidos sin errores.
- [ ] Reinicio en menos de 30 s.
- [ ] Un desconocido pide sin instrucciones.
- [ ] Todo lo simulado está etiquetado.
- [ ] Ninguna pantalla vacía, texto de relleno ni enlace roto.
- [ ] Objetivos de 11.1 y 11.2 medidos y anotados.
- [ ] Pruebas en verde y cero secretos en el repo.

### 14.2 Guion de 5 minutos

1. "¿Qué pasa cuando se le llena el local?" (30 s)
2. El dueño escanea la Mesa 4 y pide en **su** celular, con el teléfono de prueba y "Necesito factura". (60 s)
3. Mira caja: llega con sonido. Paga con transferencia; revisan juntos el comprobante y confirman. (60 s)
4. Cocina lo recibe; lo marca listo; el celular del dueño cambia solo. (45 s)
5. Cae el sello y se muestra el premio. (30 s)
6. Factura: caja escanea el QR y los datos aparecen. (30 s)
7. Marca un plato agotado y desaparece del menú. (15 s)
8. "Probémoslo 15 días en su local." Acordar fecha y mesas. (30 s)

### 14.3 Plan B

Hotspot propio · video del recorrido en el celular · capturas en PDF · QR impreso de respaldo · el día anterior abrir la demo y comprobar que el proyecto de Supabase esté activo (los planes gratuitos pueden pausarse) · no desplegar cambios el día de la reunión.

### 14.4 De demo a piloto (no construir ahora, no cerrar la puerta)

Pases reales de Wallet (integrar con Fideliza), API de Deuna, impresora, WhatsApp Cloud API, alta de locales, respaldos, monitoreo de errores, contrato y política de datos revisados.

---

## 15. Referencias (consultadas el 26-nov-2026; verifica antes de usar)

- Seguridad de datos en Next.js: https://nextjs.org/docs/app/guides/data-security
- Chuleta OWASP para Next.js: https://cheatsheetseries.owasp.org/cheatsheets/Nextjs_Security_Cheat_Sheet.html
- Claves de Supabase: https://supabase.com/docs/guides/getting-started/api-keys
- Autorización de Realtime: https://supabase.com/docs/guides/realtime/authorization
- Sesiones anónimas: https://supabase.com/docs/guides/auth/auth-anonymous
- Cambio de grants en la Data API: https://github.com/orgs/supabase/discussions/45329
- Uso permitido en Vercel (confirma que Hobby sigue siendo solo no comercial): https://vercel.com/docs/limits/fair-use-guidelines
- Pausa de proyectos gratuitos de Supabase: https://supabase.com/docs/guides/platform/free-project-pausing
- WCAG 2.2: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- Benchmark de UX en pedidos de comida (Baymard): https://baymard.com/research-articles/food-delivery-and-takeout-ux-benchmark-2026
