'use client'

import { useState } from 'react'
import { Inbox } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Chip } from '@/components/ui/chip'
import { Sheet } from '@/components/ui/sheet'
import { Toaster, mostrarToast } from '@/components/ui/toast'
import { Skeleton, SkeletonProducto, SkeletonComanda } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Comanda } from '@/components/comanda'
import { Sello } from '@/components/sello'

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="font-display text-xl font-semibold text-tinta border-b border-borde pb-2">
        {titulo}
      </h2>
      {children}
    </section>
  )
}

function Muestra({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs text-tinta-suave uppercase tracking-wide">{label}</p>
      {children}
    </div>
  )
}

const ITEMS_DEMO = [
  { nombre: 'Clásica', cantidad: 2, precioCentavos: 450, modificadores: ['Término medio', 'Extra queso'] },
  { nombre: 'Limonada', cantidad: 1, precioCentavos: 175 },
]

export default function PaginaDiseno() {
  const [sheetAbierta, setSheetAbierta]   = useState(false)
  const [selloVisible, setSelloVisible]   = useState(false)
  const [inputError, setInputError]       = useState('')

  return (
    <div className="min-h-screen bg-papel py-8">
      <Toaster />

      <div className="mx-auto max-w-2xl px-4 space-y-10">
        {/* Título */}
        <header className="space-y-1">
          <h1 className="font-display text-3xl font-black text-tinta">Sistema de diseño</h1>
          <p className="text-sm text-tinta-suave">Fideliza Mesa · solo en desarrollo</p>
        </header>

        {/* ── COLORES ── */}
        <Seccion titulo="Colores">
          <div className="grid grid-cols-5 gap-2">
            {[
              ['tinta',       '#17233C'],
              ['tinta-suave', '#4A5670'],
              ['sello',       '#3B35C4'],
              ['maiz',        '#F2B705'],
              ['listo',       '#0F7A4D'],
              ['aviso',       '#9A4D07'],
              ['atraso',      '#B42318'],
              ['borde',       '#7C879E'],
              ['papel',       '#F4F6FA'],
              ['superficie',  '#FFFFFF'],
            ].map(([nombre, hex]) => (
              <div key={nombre} className="space-y-1">
                <div
                  className="h-12 rounded-control border border-borde/30"
                  style={{ background: hex }}
                  aria-label={`Color ${nombre}: ${hex}`}
                />
                <p className="text-xs text-tinta-suave text-center">{nombre}</p>
              </div>
            ))}
          </div>
        </Seccion>

        {/* ── TIPOGRAFÍA ── */}
        <Seccion titulo="Tipografía">
          <div className="space-y-3">
            <p className="font-display text-3xl font-black text-tinta">A-27 Mesa 4 $10,75</p>
            <p className="font-display text-2xl font-bold text-tinta">Brasa Andina · Bricolage Grotesque</p>
            <p className="font-display text-xl font-semibold text-tinta">Categorías y precios grandes</p>
            <p className="font-body text-base text-tinta">Texto de interfaz · Atkinson Hyperlegible Next · Lorem ipsum dolor sit amet</p>
            <p className="font-body text-sm text-tinta-suave">Texto secundario y descripciones del menú</p>
            <p className="font-body text-xs text-tinta-suave">Metadatos y etiquetas pequeñas</p>
          </div>
        </Seccion>

        {/* ── BOTONES ── */}
        <Seccion titulo="Botones">
          <div className="flex flex-wrap gap-3">
            <Button variante="primary">Enviar pedido</Button>
            <Button variante="secondary">Ver detalle</Button>
            <Button variante="destructive">Anular</Button>
            <Button variante="ghost">Cancelar</Button>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variante="primary" cargando>Enviando…</Button>
            <Button variante="primary" disabled>Deshabilitado</Button>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variante="primary" tamaño="sm">Pequeño</Button>
            <Button variante="primary" tamaño="md">Mediano</Button>
            <Button variante="primary" tamaño="lg">Grande</Button>
          </div>
        </Seccion>

        {/* ── CAMPOS ── */}
        <Seccion titulo="Campos">
          <div className="space-y-4 max-w-sm">
            <Input label="Nombre" placeholder="¿Cómo te llamas?" required />
            <Input label="Teléfono" type="tel" placeholder="09X XXX XXXX" hint="Para tus sellos de fidelidad" />
            <Input
              label="Código de factura"
              placeholder="1234567890"
              error={inputError || undefined}
              onChange={() => setInputError('')}
            />
            <Button
              variante="secondary"
              tamaño="sm"
              onClick={() => setInputError('Cédula inválida. Revisa el número.')}
            >
              Simular error
            </Button>
          </div>
        </Seccion>

        {/* ── CHIPS ── */}
        <Seccion titulo="Chips">
          <div className="flex flex-wrap gap-2">
            <Chip variante="default">Pedido confirmado</Chip>
            <Chip variante="listo">Listo</Chip>
            <Chip variante="aviso">En preparación</Chip>
            <Chip variante="atraso">Atrasado</Chip>
            <Chip variante="sello">Pagado</Chip>
            <Chip variante="neutro">Recibido</Chip>
          </div>
        </Seccion>

        {/* ── COMANDA ── */}
        <Seccion titulo="Comanda">
          <div className="max-w-xs space-y-6">
            <Muestra label="En preparación">
              <Comanda
                codigo="A-27"
                mesa="Mesa 4"
                estadoPedido="en_preparacion"
                estadoPago="pagado"
                items={ITEMS_DEMO}
                totalCentavos={1075}
              />
            </Muestra>

            <Muestra label="Pagado (con sello)">
              <div className="relative">
                <Comanda
                  codigo="B-12"
                  mesa="Mesa 7"
                  estadoPedido="listo"
                  estadoPago="pagado"
                  items={[{ nombre: 'Costillas BBQ', cantidad: 1, precioCentavos: 890 }]}
                  totalCentavos={890}
                >
                  {selloVisible && <Sello tipo="pagado" />}
                </Comanda>
              </div>
              <Button
                variante="secondary"
                tamaño="sm"
                onClick={() => setSelloVisible(v => !v)}
                className="mt-2"
              >
                {selloVisible ? 'Quitar sello' : 'Mostrar sello'}
              </Button>
            </Muestra>
          </div>
        </Seccion>

        {/* ── HOJA (Sheet) ── */}
        <Seccion titulo="Hoja inferior">
          <Button variante="secondary" onClick={() => setSheetAbierta(true)}>
            Abrir hoja
          </Button>
          <Sheet
            abierta={sheetAbierta}
            onCerrar={() => setSheetAbierta(false)}
            titulo="Clásica · $4,50"
          >
            <div className="space-y-4">
              <p className="text-sm text-tinta-suave">
                Carne de res, lechuga, tomate, cebolla y salsa de la casa.
              </p>
              <Input label="Nota para cocina" placeholder="Sin cebolla, por favor…" />
              <Button variante="primary" className="w-full" onClick={() => setSheetAbierta(false)}>
                Agregar · $4,50
              </Button>
            </div>
          </Sheet>
        </Seccion>

        {/* ── TOASTS ── */}
        <Seccion titulo="Notificaciones">
          <div className="flex flex-wrap gap-3">
            <Button variante="secondary" onClick={() => mostrarToast('Pedido enviado a cocina.', 'exito')}>
              Toast éxito
            </Button>
            <Button variante="secondary" onClick={() => mostrarToast('No se pudo subir la foto. Revisa tu conexión y toca Reintentar.', 'error')}>
              Toast error
            </Button>
            <Button variante="secondary" onClick={() => mostrarToast('El menú se actualizó.', 'info')}>
              Toast info
            </Button>
          </div>
        </Seccion>

        {/* ── ESQUELETOS ── */}
        <Seccion titulo="Esqueletos de carga">
          <SkeletonProducto />
          <SkeletonComanda />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-32" />
          </div>
        </Seccion>

        {/* ── ESTADOS VACÍOS / ERROR ── */}
        <Seccion titulo="Estado vacío y error">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-control border border-borde bg-superficie">
              <EmptyState
                icono={Inbox}
                titulo="Sin pedidos activos"
                descripcion="Escanea una mesa para probar."
                accion={{ etiqueta: 'Ir al demo', onClick: () => {} }}
              />
            </div>
            <div className="rounded-control border border-borde bg-superficie">
              <ErrorState
                mensaje="No se pudo cargar el menú. Revisa tu conexión y toca Reintentar."
                onReintentar={() => mostrarToast('Reintentando…', 'info')}
              />
            </div>
          </div>
        </Seccion>

        {/* ── COCINA (modo oscuro) ── */}
        <Seccion titulo="Pantalla de cocina (modo oscuro)">
          <div className="rounded-control bg-cocina-fondo p-5 space-y-3">
            <div className="rounded-control bg-cocina-tarjeta p-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-display text-2xl font-bold text-cocina-texto tabular">A-27</span>
                <span className="tabular text-cocina-aviso font-mono text-lg font-bold">09:42</span>
              </div>
              <p className="text-cocina-suave text-sm">Mesa 4</p>
              <div className="border-t border-cocina-suave/20 pt-2 space-y-1">
                <p className="text-cocina-texto text-base">2× Clásica <span className="text-cocina-aviso text-xs">— Sin cebolla</span></p>
                <p className="text-cocina-texto text-base">1× Costillas BBQ</p>
              </div>
              <Button variante="primary" className="w-full mt-2 !bg-cocina-listo !text-cocina-fondo hover:opacity-90">
                Marcar listo
              </Button>
            </div>
          </div>
        </Seccion>
      </div>
    </div>
  )
}
