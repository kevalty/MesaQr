// shortcut: tipos manuales mínimos; reemplazar con `supabase gen types` cuando el CLI esté disponible

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      locales: {
        Row: {
          id: string
          slug: string
          nombre: string
          color_primario: string
          color_acento: string
          logo_url: string | null
          portada_url: string | null
          modo_cobro: 'paga_antes' | 'cuenta_abierta'
          iva_bps: number
          tope_consumidor_final: number
          abierto: boolean
          es_demo: boolean
          creado_en: string
        }
      }
      mesas: {
        Row: {
          id: string
          local_id: string
          numero: number
          token_hash: string
          activa: boolean
          creado_en: string
        }
      }
      sesiones_mesa: {
        Row: {
          id: string
          mesa_id: string
          estado: 'abierta' | 'cerrada'
          codigo: string | null
          expira_en: string | null
          creado_en: string
        }
      }
      participantes: {
        Row: {
          id: string
          sesion_id: string
          user_id: string
          nombre: string | null
          creado_en: string
        }
      }
      categorias: {
        Row: {
          id: string
          local_id: string
          nombre: string
          orden: number
          horario: Json | null
          creado_en: string
        }
      }
      productos: {
        Row: {
          id: string
          local_id: string
          categoria_id: string
          nombre: string
          descripcion: string | null
          precio_centavos: number
          foto_url: string | null
          etiquetas: string[]
          disponible: boolean
          mas_pedido: boolean
          orden: number
          creado_en: string
        }
      }
      grupos_modificadores: {
        Row: {
          id: string
          local_id: string
          producto_id: string
          nombre: string
          min: number
          max: number
          obligatorio: boolean
          creado_en: string
        }
      }
      modificadores: {
        Row: {
          id: string
          local_id: string
          grupo_id: string
          nombre: string
          extra_centavos: number
          disponible: boolean
          creado_en: string
        }
      }
      pedidos: {
        Row: {
          id: string
          local_id: string
          sesion_id: string | null
          creado_por: string | null
          canal: 'mesa' | 'mesero' | 'domicilio'
          codigo_corto: string
          estado_pedido: 'enviado' | 'confirmado' | 'en_preparacion' | 'listo' | 'entregado' | 'anulado'
          estado_pago: 'pendiente' | 'en_revision' | 'pagado' | 'rechazado'
          total_centavos: number
          motivo_anulacion: string | null
          version: number
          clave_idempotencia: string
          creado_en: string
        }
      }
      pedido_items: {
        Row: {
          id: string
          local_id: string
          pedido_id: string
          producto_id: string | null
          nombre_snapshot: string
          precio_snapshot: number
          cantidad: number
          modificadores_json: Json
          nota: string | null
          creado_en: string
        }
      }
      pagos: {
        Row: {
          id: string
          local_id: string
          sesion_id: string | null
          metodo: 'efectivo' | 'tarjeta' | 'transferencia' | 'deuna'
          monto_centavos: number
          estado: 'pendiente' | 'en_revision' | 'pagado' | 'rechazado'
          confirmado_por: string | null
          creado_en: string
        }
      }
      miembros: {
        Row: {
          id: string
          user_id: string
          local_id: string
          rol: 'admin' | 'cajero' | 'cocina' | 'mesero'
          creado_en: string
        }
      }
      avisos: {
        Row: {
          id: string
          local_id: string
          sesion_id: string
          tipo: 'llamar_mesero' | 'pedir_cuenta' | 'otro'
          atendido_por: string | null
          atendido_en: string | null
          creado_en: string
        }
      }
      tarjetas: {
        Row: {
          id: string
          local_id: string
          cliente_id: string
          creado_en: string
        }
      }
      movimientos_sellos: {
        Row: {
          id: string
          local_id: string
          tarjeta_id: string
          pedido_id: string | null
          delta: number
          motivo: string
          creado_en: string
        }
      }
    }
    Functions: {
      unirse_mesa: {
        Args: { p_local_slug: string; p_mesa_token: string }
        Returns: { sesion_id: string; mesa_numero: number; local_id: string; modo_cobro: string }
      }
      crear_pedido: {
        Args: { p_sesion_id: string; p_items: Json; p_nombre_cliente: string; p_clave_idempotencia: string }
        Returns: { pedido_id: string; codigo: string; total: number }
      }
      avanzar_pedido: {
        Args: { p_pedido_id: string; p_nuevo_estado: string }
        Returns: { ok: boolean; estado: string }
      }
      confirmar_pago: {
        Args: { p_pago_id: string; p_verificado: boolean }
        Returns: { ok: boolean }
      }
      rechazar_pago: {
        Args: { p_pago_id: string; p_motivo: string }
        Returns: { ok: boolean }
      }
      anular_pedido: {
        Args: { p_pedido_id: string; p_motivo: string }
        Returns: { ok: boolean }
      }
      crear_aviso: {
        Args: { p_sesion_id: string; p_tipo: string }
        Returns: { aviso_id: string }
      }
    }
  }
}
