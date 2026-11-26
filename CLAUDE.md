# CLAUDE.md · Fideliza Mesa

Pedido por QR, caja, cocina, pagos Ecuador, sellos.
Nombre provisional: vive en `src/config/marca.ts`.
Dueño: Keval (Kevin Bedón), Riobamba, Ecuador.
Objetivo: que un dueño acepte un piloto tras 5 min de demo.
Especificación completa: `docs/ESPECIFICACION.md` (léela por secciones según la fase).

---

## 1. Cómo trabajar

### 1.1 Primera sesión — COMPLETADA 2026-11-26
Spec copiada a `docs/ESPECIFICACION.md`. Este archivo es la versión reducida.

### 1.2 Ciclo por fase
1. Lee las secciones de la fase en `docs/ESPECIFICACION.md`. Planifica y muestra el plan.
2. Escribe primero las pruebas de reglas de negocio y seguridad.
3. Implementa en cortes verticales pequeños que se puedan ver funcionando.
4. Verifica: `pnpm check` en verde, prueba a 360 px y escritorio.
5. Critica tu diseño contra la sección 5 de la spec y corrige.
6. Actualiza la sección 3 y haz commit.
7. Detente: reporta qué quedó, qué falta, qué decisión necesitas.

### 1.3 Reglas de oro

- **Nunca** confíes en precios, totales, roles, `local_id` ni estados del navegador.
- **Nunca** expongas `SUPABASE_SECRET_KEY`. Nada secreto lleva `NEXT_PUBLIC_`.
- Toda tabla nueva: migración con RLS, políticas, `GRANT` explícito y prueba.
- Todo dinero en **centavos enteros**. Nada de `float`.
- Nada simulado se presenta como real: etiqueta **"Simulado en la demo"**.
- Ningún botón sin función. Si algo no está hecho, no aparece.
- Verifica versiones en la documentación oficial. No escribas APIs de memoria.
- Pregunta antes de: borrar datos, cambiar esquema publicado, desplegar, agregar dependencia grande.
- Commits pequeños: `tipo(ambito): descripcion`. Nunca subas `.env*`.

### 1.4 Herramientas instaladas

```
Ponytail      · código mínimo que funciona       · toda la sesión (activo)
Graphify      · grafo de conocimiento del código  · /graphify, refactorizar
agent-skills:build     · implementar incrementalmente  · tareas de código
agent-skills:plan      · plan antes de implementar    · inicio de cada fase
agent-skills:review    · revisión de código           · cierre de cada fase
agent-skills:test      · TDD, cobertura               · pruebas de cada módulo
agent-skills:security  · auditoría de seguridad       · Fase 2 y Fase 8
frontend-design        · diseño de interfaz           · Fase 1
```

---

## 2. Comandos y estructura

### 2.1 Stack
| Área | Elección |
|------|----------|
| Framework | Next.js 16 App Router, React 19 |
| Lenguaje | TypeScript `strict` |
| Paquetes | pnpm, Node LTS |
| Estilos | Tailwind CSS v4 (`@theme`) |
| Componentes | shadcn/ui (Base UI) — personalizar |
| Movimiento | Motion (`motion/react`) — solo lo de spec §5.6 |
| Validación | Zod en toda entrada del servidor |
| Backend | Supabase: Postgres, Auth, Realtime, Storage |
| Local | Supabase CLI + Docker |
| Pruebas | Vitest, Playwright, pgTAP, axe |
| Despliegue | Vercel Pro (demo comercial) |

### 2.2 Comandos
```bash
pnpm dev
pnpm check              # lint + tipos + unitarias
pnpm test:db            # pgTAP
pnpm test:e2e           # Playwright
pnpm db:reset           # migraciones + semilla
pnpm demo:crear --menu menus/<local>.json
pnpm demo:reset --local <slug>
pnpm build && pnpm start
```

### 2.3 Estructura
```
src/
  app/
    (cliente)/m/[local]/[token]/
    (cliente)/domicilios/[local]/
    (equipo)/caja/  cocina/  mesero/  panel/
    demo/
  features/<dominio>/
  server/dal/
  lib/
  config/marca.ts
supabase/migrations/  seed.sql  tests/
menus/
scripts/
docs/
```

---

## 3. Estado actual

**Estado:** Fase 0 iniciada. Especificación copiada a `docs/ESPECIFICACION.md`.
**Siguiente:** aprobación del plan de Fase 0 → scaffolding del proyecto.

### Registro de decisiones
- 2026-11-26 · Primero demo, luego piloto.
- 2026-11-26 · Comprobante subido dentro de la app, WhatsApp es respaldo. La foto nunca aprueba sola.
- 2026-11-26 · Dos modos: `paga_antes` y `cuenta_abierta`.
- 2026-11-26 · La app no emite facturas: entrega los datos a caja.
- 2026-11-26 · Wallet, chatbot WhatsApp y Deuna automático van simulados y etiquetados.

### Preguntas abiertas
- Nombre definitivo y dominio.
- Primer restaurante prospecto, su menú y sus fotos.
- Fecha de la primera reunión.
- Número de WhatsApp para respaldo de comprobantes.

---

## Tabla fase → secciones de `docs/ESPECIFICACION.md`

| Fase | Lee en la spec |
|------|----------------|
| 0 · Base | §1, §2, §10.7 |
| 1 · Sistema de diseño | §5 completo |
| 2 · Datos y seguridad | §7, §8, §9, §10 |
| 3 · Cliente | §6.1, §7, §9.2 |
| 4 · Caja y cocina | §6.2, §6.3, §9.3 |
| 5 · Transferencia, factura, sellos | §6.1 (pago), §6.2, §7.3, §7.4 |
| 6 · Centro de demo | §6.7, §12, §14 |
| 7 · P1 | §6.4, §6.5, §6.6 |
| 8 · Endurecimiento | §10, §11 completos |
