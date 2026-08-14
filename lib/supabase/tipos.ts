// Generado automáticamente desde el esquema. No editar a mano.
// Regenerar con:  pnpm db:tipos

export type Json = string | number | boolean | null | { [k: string]: Json } | Json[];

export type Database = {
  public: {
    Tables: {
      auditoria: {
        Row: {
          id: number
          org_id: string | null
          usuario_id: string | null
          origen: string
          accion: string
          entidad: string
          entidad_id: string | null
          antes: Json | null
          despues: Json | null
          ip: string | null
          agente: string | null
          ocurrido_at: string
        }
        Insert: {
          id?: number
          org_id?: string | null
          usuario_id?: string | null
          origen?: string
          accion: string
          entidad: string
          entidad_id?: string | null
          antes?: Json | null
          despues?: Json | null
          ip?: string | null
          agente?: string | null
          ocurrido_at?: string
        }
        Update: {
          id?: number
          org_id?: string | null
          usuario_id?: string | null
          origen?: string
          accion?: string
          entidad?: string
          entidad_id?: string | null
          antes?: Json | null
          despues?: Json | null
          ip?: string | null
          agente?: string | null
          ocurrido_at?: string
        }
        Relationships: []
      }
      ausencias: {
        Row: {
          id: string
          org_id: string
          profesional_id: string | null
          motivo: string | null
          inicio_at: string
          fin_at: string
          creado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          profesional_id?: string | null
          motivo?: string | null
          inicio_at: string
          fin_at: string
          creado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          profesional_id?: string | null
          motivo?: string | null
          inicio_at?: string
          fin_at?: string
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ausencias_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ausencias_profesional_id_fkey"
            columns: ["profesional_id"]
            isOneToOne: false
            referencedRelation: "profesionales"
            referencedColumns: ["id"]
          }
        ]
      }
      borradores: {
        Row: {
          id: string
          org_id: string
          conversacion_id: string
          mensaje_origen_id: string | null
          cuerpo: string
          modelo: string
          version_prompt: string
          latencia_ms: number | null
          tokens_entrada: number | null
          tokens_salida: number | null
          estado: Database["public"]["Enums"]["estado_borrador"]
          cuerpo_final: string | null
          resuelto_por: string | null
          resuelto_at: string | null
          creado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          conversacion_id: string
          mensaje_origen_id?: string | null
          cuerpo: string
          modelo: string
          version_prompt: string
          latencia_ms?: number | null
          tokens_entrada?: number | null
          tokens_salida?: number | null
          estado?: Database["public"]["Enums"]["estado_borrador"]
          cuerpo_final?: string | null
          resuelto_por?: string | null
          resuelto_at?: string | null
          creado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          conversacion_id?: string
          mensaje_origen_id?: string | null
          cuerpo?: string
          modelo?: string
          version_prompt?: string
          latencia_ms?: number | null
          tokens_entrada?: number | null
          tokens_salida?: number | null
          estado?: Database["public"]["Enums"]["estado_borrador"]
          cuerpo_final?: string | null
          resuelto_por?: string | null
          resuelto_at?: string | null
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "borradores_conversacion_id_fkey"
            columns: ["conversacion_id"]
            isOneToOne: false
            referencedRelation: "conversaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "borradores_mensaje_origen_id_fkey"
            columns: ["mensaje_origen_id"]
            isOneToOne: false
            referencedRelation: "mensajes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "borradores_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "borradores_resuelto_por_fkey"
            columns: ["resuelto_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      campanas: {
        Row: {
          id: string
          org_id: string
          canal_id: string
          plantilla_id: string | null
          nombre: string
          audiencia: Json
          estado: Database["public"]["Enums"]["estado_campana"]
          programada_at: string | null
          iniciada_at: string | null
          finalizada_at: string | null
          creada_por: string | null
          creado_at: string
          actualizado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          canal_id: string
          plantilla_id?: string | null
          nombre: string
          audiencia?: Json
          estado?: Database["public"]["Enums"]["estado_campana"]
          programada_at?: string | null
          iniciada_at?: string | null
          finalizada_at?: string | null
          creada_por?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          canal_id?: string
          plantilla_id?: string | null
          nombre?: string
          audiencia?: Json
          estado?: Database["public"]["Enums"]["estado_campana"]
          programada_at?: string | null
          iniciada_at?: string | null
          finalizada_at?: string | null
          creada_por?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campanas_canal_id_fkey"
            columns: ["canal_id"]
            isOneToOne: false
            referencedRelation: "canales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanas_creada_por_fkey"
            columns: ["creada_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanas_plantilla_id_fkey"
            columns: ["plantilla_id"]
            isOneToOne: false
            referencedRelation: "plantillas"
            referencedColumns: ["id"]
          }
        ]
      }
      campanas_destinatarios: {
        Row: {
          id: string
          org_id: string
          campana_id: string
          paciente_id: string
          mensaje_id: string | null
          estado: Database["public"]["Enums"]["estado_destinatario"]
          error: string | null
          enviado_at: string | null
        }
        Insert: {
          id?: string
          org_id: string
          campana_id: string
          paciente_id: string
          mensaje_id?: string | null
          estado?: Database["public"]["Enums"]["estado_destinatario"]
          error?: string | null
          enviado_at?: string | null
        }
        Update: {
          id?: string
          org_id?: string
          campana_id?: string
          paciente_id?: string
          mensaje_id?: string | null
          estado?: Database["public"]["Enums"]["estado_destinatario"]
          error?: string | null
          enviado_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campanas_destinatarios_campana_id_fkey"
            columns: ["campana_id"]
            isOneToOne: false
            referencedRelation: "campanas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanas_destinatarios_mensaje_id_fkey"
            columns: ["mensaje_id"]
            isOneToOne: false
            referencedRelation: "mensajes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanas_destinatarios_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanas_destinatarios_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          }
        ]
      }
      canales: {
        Row: {
          id: string
          org_id: string
          sede_id: string | null
          proveedor: Database["public"]["Enums"]["proveedor_canal"]
          waba_id: string | null
          phone_number_id: string | null
          numero: string
          nombre_verificado: string | null
          estado: Database["public"]["Enums"]["estado_canal"]
          secreto_id: string | null
          ultimo_error: string | null
          creado_at: string
          actualizado_at: string
          identificador: string | null
          etiqueta: string | null
        }
        Insert: {
          id?: string
          org_id: string
          sede_id?: string | null
          proveedor?: Database["public"]["Enums"]["proveedor_canal"]
          waba_id?: string | null
          phone_number_id?: string | null
          numero: string
          nombre_verificado?: string | null
          estado?: Database["public"]["Enums"]["estado_canal"]
          secreto_id?: string | null
          ultimo_error?: string | null
          creado_at?: string
          actualizado_at?: string
          identificador?: string | null
          etiqueta?: string | null
        }
        Update: {
          id?: string
          org_id?: string
          sede_id?: string | null
          proveedor?: Database["public"]["Enums"]["proveedor_canal"]
          waba_id?: string | null
          phone_number_id?: string | null
          numero?: string
          nombre_verificado?: string | null
          estado?: Database["public"]["Enums"]["estado_canal"]
          secreto_id?: string | null
          ultimo_error?: string | null
          creado_at?: string
          actualizado_at?: string
          identificador?: string | null
          etiqueta?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "canales_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "canales_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          }
        ]
      }
      citas: {
        Row: {
          id: string
          org_id: string
          sede_id: string
          paciente_id: string
          prestacion_id: string
          profesional_id: string
          inicio_at: string
          fin_at: string
          estado: Database["public"]["Enums"]["estado_cita"]
          reservada_por: string | null
          canal: Database["public"]["Enums"]["canal_reserva"]
          precio_clp: number | null
          notas: string | null
          cancelada_at: string | null
          cancelada_por: string | null
          motivo_cancelacion: string | null
          google_event_id: string | null
          creado_at: string
          actualizado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          sede_id: string
          paciente_id: string
          prestacion_id: string
          profesional_id: string
          inicio_at: string
          fin_at: string
          estado?: Database["public"]["Enums"]["estado_cita"]
          reservada_por?: string | null
          canal?: Database["public"]["Enums"]["canal_reserva"]
          precio_clp?: number | null
          notas?: string | null
          cancelada_at?: string | null
          cancelada_por?: string | null
          motivo_cancelacion?: string | null
          google_event_id?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          sede_id?: string
          paciente_id?: string
          prestacion_id?: string
          profesional_id?: string
          inicio_at?: string
          fin_at?: string
          estado?: Database["public"]["Enums"]["estado_cita"]
          reservada_por?: string | null
          canal?: Database["public"]["Enums"]["canal_reserva"]
          precio_clp?: number | null
          notas?: string | null
          cancelada_at?: string | null
          cancelada_por?: string | null
          motivo_cancelacion?: string | null
          google_event_id?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "citas_cancelada_por_fkey"
            columns: ["cancelada_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citas_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citas_prestacion_id_fkey"
            columns: ["prestacion_id"]
            isOneToOne: false
            referencedRelation: "prestaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citas_profesional_id_fkey"
            columns: ["profesional_id"]
            isOneToOne: false
            referencedRelation: "profesionales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citas_reservada_por_fkey"
            columns: ["reservada_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citas_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          }
        ]
      }
      consentimientos: {
        Row: {
          id: string
          org_id: string
          paciente_id: string
          proposito: Database["public"]["Enums"]["proposito_consentimiento"]
          otorgado: boolean
          via: Database["public"]["Enums"]["via_consentimiento"]
          evidencia: Json
          otorgado_at: string
          revocado_at: string | null
          creado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          paciente_id: string
          proposito: Database["public"]["Enums"]["proposito_consentimiento"]
          otorgado: boolean
          via: Database["public"]["Enums"]["via_consentimiento"]
          evidencia?: Json
          otorgado_at?: string
          revocado_at?: string | null
          creado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          paciente_id?: string
          proposito?: Database["public"]["Enums"]["proposito_consentimiento"]
          otorgado?: boolean
          via?: Database["public"]["Enums"]["via_consentimiento"]
          evidencia?: Json
          otorgado_at?: string
          revocado_at?: string | null
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consentimientos_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consentimientos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          }
        ]
      }
      consumo: {
        Row: {
          org_id: string
          periodo: string
          clave: string
          usado: number
        }
        Insert: {
          org_id: string
          periodo: string
          clave: string
          usado?: number
        }
        Update: {
          org_id?: string
          periodo?: string
          clave?: string
          usado?: number
        }
        Relationships: [
          {
            foreignKeyName: "consumo_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      conversaciones: {
        Row: {
          id: string
          org_id: string
          canal_id: string
          paciente_id: string
          estado: Database["public"]["Enums"]["estado_conversacion"]
          asignada_a: string | null
          sin_leer: number
          ultimo_mensaje_at: string | null
          ultimo_entrante_at: string | null
          ventana_expira_at: string | null
          pospuesta_hasta: string | null
          creado_at: string
          actualizado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          canal_id: string
          paciente_id: string
          estado?: Database["public"]["Enums"]["estado_conversacion"]
          asignada_a?: string | null
          sin_leer?: number
          ultimo_mensaje_at?: string | null
          ultimo_entrante_at?: string | null
          ventana_expira_at?: string | null
          pospuesta_hasta?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          canal_id?: string
          paciente_id?: string
          estado?: Database["public"]["Enums"]["estado_conversacion"]
          asignada_a?: string | null
          sin_leer?: number
          ultimo_mensaje_at?: string | null
          ultimo_entrante_at?: string | null
          ventana_expira_at?: string | null
          pospuesta_hasta?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversaciones_asignada_a_fkey"
            columns: ["asignada_a"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversaciones_canal_id_fkey"
            columns: ["canal_id"]
            isOneToOne: false
            referencedRelation: "canales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversaciones_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversaciones_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          }
        ]
      }
      equipo_odyssai: {
        Row: {
          usuario_id: string
          nivel: string
          creado_at: string
        }
        Insert: {
          usuario_id: string
          nivel?: string
          creado_at?: string
        }
        Update: {
          usuario_id?: string
          nivel?: string
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipo_odyssai_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      escaladas: {
        Row: {
          id: string
          org_id: string
          conversacion_id: string
          mensaje_id: string | null
          motivo: Database["public"]["Enums"]["motivo_escalada"]
          detalle: string | null
          atendida_at: string | null
          atendida_por: string | null
          creado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          conversacion_id: string
          mensaje_id?: string | null
          motivo: Database["public"]["Enums"]["motivo_escalada"]
          detalle?: string | null
          atendida_at?: string | null
          atendida_por?: string | null
          creado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          conversacion_id?: string
          mensaje_id?: string | null
          motivo?: Database["public"]["Enums"]["motivo_escalada"]
          detalle?: string | null
          atendida_at?: string | null
          atendida_por?: string | null
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "escaladas_atendida_por_fkey"
            columns: ["atendida_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escaladas_conversacion_id_fkey"
            columns: ["conversacion_id"]
            isOneToOne: false
            referencedRelation: "conversaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escaladas_mensaje_id_fkey"
            columns: ["mensaje_id"]
            isOneToOne: false
            referencedRelation: "mensajes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escaladas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      etiquetas: {
        Row: {
          id: string
          org_id: string
          nombre: string
          color: string
        }
        Insert: {
          id?: string
          org_id: string
          nombre: string
          color?: string
        }
        Update: {
          id?: string
          org_id?: string
          nombre?: string
          color?: string
        }
        Relationships: [
          {
            foreignKeyName: "etiquetas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      eventos_pago: {
        Row: {
          proveedor: string
          evento_id: string
          org_id: string | null
          tipo: string
          payload: Json
          procesado_at: string
        }
        Insert: {
          proveedor: string
          evento_id: string
          org_id?: string | null
          tipo: string
          payload: Json
          procesado_at?: string
        }
        Update: {
          proveedor?: string
          evento_id?: string
          org_id?: string | null
          tipo?: string
          payload?: Json
          procesado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "eventos_pago_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      facturas: {
        Row: {
          id: string
          org_id: string
          numero: string
          monto_clp: number
          iva_clp: number
          estado: Database["public"]["Enums"]["estado_factura"]
          periodo_inicio: string
          periodo_fin: string
          emitida_at: string
          pagada_at: string | null
          proveedor_factura_id: string | null
          folio_sii: string | null
          pdf_url: string | null
        }
        Insert: {
          id?: string
          org_id: string
          numero: string
          monto_clp: number
          iva_clp?: number
          estado?: Database["public"]["Enums"]["estado_factura"]
          periodo_inicio: string
          periodo_fin: string
          emitida_at?: string
          pagada_at?: string | null
          proveedor_factura_id?: string | null
          folio_sii?: string | null
          pdf_url?: string | null
        }
        Update: {
          id?: string
          org_id?: string
          numero?: string
          monto_clp?: number
          iva_clp?: number
          estado?: Database["public"]["Enums"]["estado_factura"]
          periodo_inicio?: string
          periodo_fin?: string
          emitida_at?: string
          pagada_at?: string | null
          proveedor_factura_id?: string | null
          folio_sii?: string | null
          pdf_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "facturas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      incidentes: {
        Row: {
          id: string
          org_id: string | null
          detectado_at: string
          gravedad: Database["public"]["Enums"]["gravedad_incidente"]
          descripcion: string
          personas_afectadas: number | null
          categorias: string[] | null
          contenido_at: string | null
          notificar_antes_de: string | null
          agencia_notificada_at: string | null
          personas_notificadas_at: string | null
          informe_url: string | null
          creado_at: string
        }
        Insert: {
          id?: string
          org_id?: string | null
          detectado_at: string
          gravedad: Database["public"]["Enums"]["gravedad_incidente"]
          descripcion: string
          personas_afectadas?: number | null
          categorias?: string[] | null
          contenido_at?: string | null
          notificar_antes_de?: string | null
          agencia_notificada_at?: string | null
          personas_notificadas_at?: string | null
          informe_url?: string | null
          creado_at?: string
        }
        Update: {
          id?: string
          org_id?: string | null
          detectado_at?: string
          gravedad?: Database["public"]["Enums"]["gravedad_incidente"]
          descripcion?: string
          personas_afectadas?: number | null
          categorias?: string[] | null
          contenido_at?: string | null
          notificar_antes_de?: string | null
          agencia_notificada_at?: string | null
          personas_notificadas_at?: string | null
          informe_url?: string | null
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidentes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      invitaciones: {
        Row: {
          id: string
          org_id: string
          email: string
          rol: Database["public"]["Enums"]["rol_miembro"]
          token_hash: string
          invitado_por: string
          expira_at: string
          aceptada_at: string | null
          revocada_at: string | null
          creado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          email: string
          rol?: Database["public"]["Enums"]["rol_miembro"]
          token_hash: string
          invitado_por: string
          expira_at?: string
          aceptada_at?: string | null
          revocada_at?: string | null
          creado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          email?: string
          rol?: Database["public"]["Enums"]["rol_miembro"]
          token_hash?: string
          invitado_por?: string
          expira_at?: string
          aceptada_at?: string | null
          revocada_at?: string | null
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitaciones_invitado_por_fkey"
            columns: ["invitado_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitaciones_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      membresias: {
        Row: {
          id: string
          org_id: string
          usuario_id: string
          rol: Database["public"]["Enums"]["rol_miembro"]
          estado: Database["public"]["Enums"]["estado_miembro"]
          invitado_por: string | null
          ingreso_at: string | null
          creado_at: string
          actualizado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          usuario_id: string
          rol?: Database["public"]["Enums"]["rol_miembro"]
          estado?: Database["public"]["Enums"]["estado_miembro"]
          invitado_por?: string | null
          ingreso_at?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          usuario_id?: string
          rol?: Database["public"]["Enums"]["rol_miembro"]
          estado?: Database["public"]["Enums"]["estado_miembro"]
          invitado_por?: string | null
          ingreso_at?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "membresias_invitado_por_fkey"
            columns: ["invitado_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membresias_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membresias_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      mensajes: {
        Row: {
          id: string
          org_id: string
          conversacion_id: string
          direccion: Database["public"]["Enums"]["direccion_mensaje"]
          emisor: Database["public"]["Enums"]["emisor_mensaje"]
          usuario_id: string | null
          cuerpo: string | null
          media_url: string | null
          media_tipo: string | null
          plantilla: string | null
          wa_id: string | null
          estado: Database["public"]["Enums"]["estado_mensaje"]
          error_codigo: string | null
          error_detalle: string | null
          enviado_at: string | null
          entregado_at: string | null
          leido_at: string | null
          creado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          conversacion_id: string
          direccion: Database["public"]["Enums"]["direccion_mensaje"]
          emisor: Database["public"]["Enums"]["emisor_mensaje"]
          usuario_id?: string | null
          cuerpo?: string | null
          media_url?: string | null
          media_tipo?: string | null
          plantilla?: string | null
          wa_id?: string | null
          estado?: Database["public"]["Enums"]["estado_mensaje"]
          error_codigo?: string | null
          error_detalle?: string | null
          enviado_at?: string | null
          entregado_at?: string | null
          leido_at?: string | null
          creado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          conversacion_id?: string
          direccion?: Database["public"]["Enums"]["direccion_mensaje"]
          emisor?: Database["public"]["Enums"]["emisor_mensaje"]
          usuario_id?: string | null
          cuerpo?: string | null
          media_url?: string | null
          media_tipo?: string | null
          plantilla?: string | null
          wa_id?: string | null
          estado?: Database["public"]["Enums"]["estado_mensaje"]
          error_codigo?: string | null
          error_detalle?: string | null
          enviado_at?: string | null
          entregado_at?: string | null
          leido_at?: string | null
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mensajes_conversacion_id_fkey"
            columns: ["conversacion_id"]
            isOneToOne: false
            referencedRelation: "conversaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensajes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensajes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      modo_ausencia: {
        Row: {
          org_id: string
          activo: boolean
          desde_at: string | null
          hasta_at: string | null
          mensaje_bienvenida: string | null
          puede_dar_precios: boolean
          puede_agendar: boolean
          puede_reagendar: boolean
          avisar_a: string | null
          creado_at: string
          actualizado_at: string
        }
        Insert: {
          org_id: string
          activo?: boolean
          desde_at?: string | null
          hasta_at?: string | null
          mensaje_bienvenida?: string | null
          puede_dar_precios?: boolean
          puede_agendar?: boolean
          puede_reagendar?: boolean
          avisar_a?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Update: {
          org_id?: string
          activo?: boolean
          desde_at?: string | null
          hasta_at?: string | null
          mensaje_bienvenida?: string | null
          puede_dar_precios?: boolean
          puede_agendar?: boolean
          puede_reagendar?: boolean
          avisar_a?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "modo_ausencia_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      notas: {
        Row: {
          id: string
          org_id: string
          paciente_id: string
          autor_id: string | null
          tipo: Database["public"]["Enums"]["tipo_nota"]
          cuerpo: string
          creado_at: string
          actualizado_at: string
          eliminado_at: string | null
        }
        Insert: {
          id?: string
          org_id: string
          paciente_id: string
          autor_id?: string | null
          tipo?: Database["public"]["Enums"]["tipo_nota"]
          cuerpo: string
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
        }
        Update: {
          id?: string
          org_id?: string
          paciente_id?: string
          autor_id?: string | null
          tipo?: Database["public"]["Enums"]["tipo_nota"]
          cuerpo?: string
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notas_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          }
        ]
      }
      organizaciones: {
        Row: {
          id: string
          slug: string
          razon_social: string
          nombre: string
          rut: string | null
          vertical: Database["public"]["Enums"]["vertical"]
          pais: string
          zona_horaria: string
          moneda: string
          logo_url: string | null
          onboarding_completado_at: string | null
          creado_at: string
          actualizado_at: string
          eliminado_at: string | null
        }
        Insert: {
          id?: string
          slug: string
          razon_social: string
          nombre: string
          rut?: string | null
          vertical?: Database["public"]["Enums"]["vertical"]
          pais?: string
          zona_horaria?: string
          moneda?: string
          logo_url?: string | null
          onboarding_completado_at?: string | null
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
        }
        Update: {
          id?: string
          slug?: string
          razon_social?: string
          nombre?: string
          rut?: string | null
          vertical?: Database["public"]["Enums"]["vertical"]
          pais?: string
          zona_horaria?: string
          moneda?: string
          logo_url?: string | null
          onboarding_completado_at?: string | null
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
        }
        Relationships: []
      }
      pacientes: {
        Row: {
          id: string
          org_id: string
          nombre: string
          apellido: string | null
          rut: string | null
          fecha_nacimiento: string | null
          email: string | null
          telefono: string | null
          telefono_crudo: string | null
          etapa: Database["public"]["Enums"]["etapa_paciente"]
          origen: Database["public"]["Enums"]["origen_paciente"]
          sede_id: string | null
          responsable_id: string | null
          notas: string | null
          resumen_ia: string | null
          visto_at: string | null
          creado_at: string
          actualizado_at: string
          eliminado_at: string | null
        }
        Insert: {
          id?: string
          org_id: string
          nombre: string
          apellido?: string | null
          rut?: string | null
          fecha_nacimiento?: string | null
          email?: string | null
          telefono?: string | null
          telefono_crudo?: string | null
          etapa?: Database["public"]["Enums"]["etapa_paciente"]
          origen?: Database["public"]["Enums"]["origen_paciente"]
          sede_id?: string | null
          responsable_id?: string | null
          notas?: string | null
          resumen_ia?: string | null
          visto_at?: string | null
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
        }
        Update: {
          id?: string
          org_id?: string
          nombre?: string
          apellido?: string | null
          rut?: string | null
          fecha_nacimiento?: string | null
          email?: string | null
          telefono?: string | null
          telefono_crudo?: string | null
          etapa?: Database["public"]["Enums"]["etapa_paciente"]
          origen?: Database["public"]["Enums"]["origen_paciente"]
          sede_id?: string | null
          responsable_id?: string | null
          notas?: string | null
          resumen_ia?: string | null
          visto_at?: string | null
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pacientes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pacientes_responsable_id_fkey"
            columns: ["responsable_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pacientes_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          }
        ]
      }
      pacientes_etiquetas: {
        Row: {
          paciente_id: string
          etiqueta_id: string
          org_id: string
        }
        Insert: {
          paciente_id: string
          etiqueta_id: string
          org_id: string
        }
        Update: {
          paciente_id?: string
          etiqueta_id?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pacientes_etiquetas_etiqueta_id_fkey"
            columns: ["etiqueta_id"]
            isOneToOne: false
            referencedRelation: "etiquetas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pacientes_etiquetas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pacientes_etiquetas_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          }
        ]
      }
      pagos: {
        Row: {
          id: string
          org_id: string
          monto_clp: number
          proveedor: Database["public"]["Enums"]["proveedor_pago"]
          referencia: string | null
          comprobante_url: string | null
          estado: Database["public"]["Enums"]["estado_pago"]
          cubre_desde: string
          cubre_hasta: string
          plan_codigo: string | null
          registrado_por: string | null
          validado_por: string | null
          validado_at: string | null
          notas: string | null
          creado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          monto_clp: number
          proveedor?: Database["public"]["Enums"]["proveedor_pago"]
          referencia?: string | null
          comprobante_url?: string | null
          estado?: Database["public"]["Enums"]["estado_pago"]
          cubre_desde: string
          cubre_hasta: string
          plan_codigo?: string | null
          registrado_por?: string | null
          validado_por?: string | null
          validado_at?: string | null
          notas?: string | null
          creado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          monto_clp?: number
          proveedor?: Database["public"]["Enums"]["proveedor_pago"]
          referencia?: string | null
          comprobante_url?: string | null
          estado?: Database["public"]["Enums"]["estado_pago"]
          cubre_desde?: string
          cubre_hasta?: string
          plan_codigo?: string | null
          registrado_por?: string | null
          validado_por?: string | null
          validado_at?: string | null
          notas?: string | null
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pagos_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_plan_codigo_fkey"
            columns: ["plan_codigo"]
            isOneToOne: false
            referencedRelation: "planes"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "pagos_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_validado_por_fkey"
            columns: ["validado_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      perfil_clinica: {
        Row: {
          org_id: string
          descripcion: string | null
          historia: string | null
          equipo: string | null
          sitio_web: string | null
          tono: string
          horario_atencion: Json
          telefono_urgencias: string | null
          completado_at: string | null
          creado_at: string
          actualizado_at: string
        }
        Insert: {
          org_id: string
          descripcion?: string | null
          historia?: string | null
          equipo?: string | null
          sitio_web?: string | null
          tono?: string
          horario_atencion?: Json
          telefono_urgencias?: string | null
          completado_at?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Update: {
          org_id?: string
          descripcion?: string | null
          historia?: string | null
          equipo?: string | null
          sitio_web?: string | null
          tono?: string
          horario_atencion?: Json
          telefono_urgencias?: string | null
          completado_at?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfil_clinica_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      permisos_soporte: {
        Row: {
          id: string
          org_id: string
          usuario_id: string
          otorgado_por: string
          motivo: string
          expira_at: string
          revocado_at: string | null
          creado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          usuario_id: string
          otorgado_por: string
          motivo: string
          expira_at: string
          revocado_at?: string | null
          creado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          usuario_id?: string
          otorgado_por?: string
          motivo?: string
          expira_at?: string
          revocado_at?: string | null
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "permisos_soporte_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permisos_soporte_otorgado_por_fkey"
            columns: ["otorgado_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permisos_soporte_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      planes: {
        Row: {
          codigo: string
          nombre: string
          precio_mensual: number
          precio_anual: number | null
          dias_prueba: number
          publico: boolean
          orden: number
        }
        Insert: {
          codigo: string
          nombre: string
          precio_mensual: number
          precio_anual?: number | null
          dias_prueba?: number
          publico?: boolean
          orden?: number
        }
        Update: {
          codigo?: string
          nombre?: string
          precio_mensual?: number
          precio_anual?: number | null
          dias_prueba?: number
          publico?: boolean
          orden?: number
        }
        Relationships: []
      }
      planes_limites: {
        Row: {
          plan_codigo: string
          clave: string
          limite: number | null
          habilitado: boolean
        }
        Insert: {
          plan_codigo: string
          clave: string
          limite?: number | null
          habilitado?: boolean
        }
        Update: {
          plan_codigo?: string
          clave?: string
          limite?: number | null
          habilitado?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "planes_limites_plan_codigo_fkey"
            columns: ["plan_codigo"]
            isOneToOne: false
            referencedRelation: "planes"
            referencedColumns: ["codigo"]
          }
        ]
      }
      plantillas: {
        Row: {
          id: string
          org_id: string
          canal_id: string | null
          nombre: string
          idioma: string
          categoria: Database["public"]["Enums"]["categoria_plantilla"]
          cuerpo: string
          variables: Json
          estado_meta: Database["public"]["Enums"]["estado_plantilla"]
          meta_id: string | null
          creado_at: string
          actualizado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          canal_id?: string | null
          nombre: string
          idioma?: string
          categoria: Database["public"]["Enums"]["categoria_plantilla"]
          cuerpo: string
          variables?: Json
          estado_meta?: Database["public"]["Enums"]["estado_plantilla"]
          meta_id?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          canal_id?: string | null
          nombre?: string
          idioma?: string
          categoria?: Database["public"]["Enums"]["categoria_plantilla"]
          cuerpo?: string
          variables?: Json
          estado_meta?: Database["public"]["Enums"]["estado_plantilla"]
          meta_id?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantillas_canal_id_fkey"
            columns: ["canal_id"]
            isOneToOne: false
            referencedRelation: "canales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantillas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      preguntas_frecuentes: {
        Row: {
          id: string
          org_id: string
          pregunta: string
          respuesta: string
          orden: number
          activa: boolean
          creado_at: string
          actualizado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          pregunta: string
          respuesta: string
          orden?: number
          activa?: boolean
          creado_at?: string
          actualizado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          pregunta?: string
          respuesta?: string
          orden?: number
          activa?: boolean
          creado_at?: string
          actualizado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "preguntas_frecuentes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      prestaciones: {
        Row: {
          id: string
          org_id: string
          nombre: string
          descripcion: string | null
          duracion_min: number
          buffer_min: number
          precio_clp: number | null
          precio_visible: boolean
          categoria: string | null
          color: string
          activa: boolean
          orden: number
          creado_at: string
          actualizado_at: string
          eliminado_at: string | null
          descripcion_publica: string | null
          contraindicaciones: string | null
          requiere_evaluacion: boolean
          duracion_efecto: string | null
        }
        Insert: {
          id?: string
          org_id: string
          nombre: string
          descripcion?: string | null
          duracion_min: number
          buffer_min?: number
          precio_clp?: number | null
          precio_visible?: boolean
          categoria?: string | null
          color?: string
          activa?: boolean
          orden?: number
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
          descripcion_publica?: string | null
          contraindicaciones?: string | null
          requiere_evaluacion?: boolean
          duracion_efecto?: string | null
        }
        Update: {
          id?: string
          org_id?: string
          nombre?: string
          descripcion?: string | null
          duracion_min?: number
          buffer_min?: number
          precio_clp?: number | null
          precio_visible?: boolean
          categoria?: string | null
          color?: string
          activa?: boolean
          orden?: number
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
          descripcion_publica?: string | null
          contraindicaciones?: string | null
          requiere_evaluacion?: boolean
          duracion_efecto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prestaciones_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      profesionales: {
        Row: {
          id: string
          org_id: string
          usuario_id: string | null
          nombre: string
          tratamiento: string | null
          especialidad: string | null
          color: string
          activo: boolean
          creado_at: string
          actualizado_at: string
          eliminado_at: string | null
        }
        Insert: {
          id?: string
          org_id: string
          usuario_id?: string | null
          nombre: string
          tratamiento?: string | null
          especialidad?: string | null
          color?: string
          activo?: boolean
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
        }
        Update: {
          id?: string
          org_id?: string
          usuario_id?: string | null
          nombre?: string
          tratamiento?: string | null
          especialidad?: string | null
          color?: string
          activo?: boolean
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profesionales_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profesionales_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      profesionales_prestaciones: {
        Row: {
          org_id: string
          profesional_id: string
          prestacion_id: string
        }
        Insert: {
          org_id: string
          profesional_id: string
          prestacion_id: string
        }
        Update: {
          org_id?: string
          profesional_id?: string
          prestacion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profesionales_prestaciones_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profesionales_prestaciones_prestacion_id_fkey"
            columns: ["prestacion_id"]
            isOneToOne: false
            referencedRelation: "prestaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profesionales_prestaciones_profesional_id_fkey"
            columns: ["profesional_id"]
            isOneToOne: false
            referencedRelation: "profesionales"
            referencedColumns: ["id"]
          }
        ]
      }
      recordatorios: {
        Row: {
          id: string
          org_id: string
          cita_id: string
          horas_antes: number
          programado_at: string
          enviado_at: string | null
          estado: Database["public"]["Enums"]["estado_recordatorio"]
          error: string | null
          creado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          cita_id: string
          horas_antes: number
          programado_at: string
          enviado_at?: string | null
          estado?: Database["public"]["Enums"]["estado_recordatorio"]
          error?: string | null
          creado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          cita_id?: string
          horas_antes?: number
          programado_at?: string
          enviado_at?: string | null
          estado?: Database["public"]["Enums"]["estado_recordatorio"]
          error?: string | null
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recordatorios_cita_id_fkey"
            columns: ["cita_id"]
            isOneToOne: false
            referencedRelation: "citas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recordatorios_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      reglas_disponibilidad: {
        Row: {
          id: string
          org_id: string
          profesional_id: string
          sede_id: string | null
          dia_semana: number
          hora_inicio: string
          hora_fin: string
          vigente_desde: string | null
          vigente_hasta: string | null
          creado_at: string
        }
        Insert: {
          id?: string
          org_id: string
          profesional_id: string
          sede_id?: string | null
          dia_semana: number
          hora_inicio: string
          hora_fin: string
          vigente_desde?: string | null
          vigente_hasta?: string | null
          creado_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          profesional_id?: string
          sede_id?: string | null
          dia_semana?: number
          hora_inicio?: string
          hora_fin?: string
          vigente_desde?: string | null
          vigente_hasta?: string | null
          creado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reglas_disponibilidad_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reglas_disponibilidad_profesional_id_fkey"
            columns: ["profesional_id"]
            isOneToOne: false
            referencedRelation: "profesionales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reglas_disponibilidad_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          }
        ]
      }
      retencion: {
        Row: {
          entidad: string
          meses: number
          estrategia: string
          activa: boolean
        }
        Insert: {
          entidad: string
          meses: number
          estrategia: string
          activa?: boolean
        }
        Update: {
          entidad?: string
          meses?: number
          estrategia?: string
          activa?: boolean
        }
        Relationships: []
      }
      sedes: {
        Row: {
          id: string
          org_id: string
          nombre: string
          direccion: string | null
          comuna: string | null
          region: string | null
          telefono: string | null
          es_principal: boolean
          creado_at: string
          actualizado_at: string
          eliminado_at: string | null
        }
        Insert: {
          id?: string
          org_id: string
          nombre: string
          direccion?: string | null
          comuna?: string | null
          region?: string | null
          telefono?: string | null
          es_principal?: boolean
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
        }
        Update: {
          id?: string
          org_id?: string
          nombre?: string
          direccion?: string | null
          comuna?: string | null
          region?: string | null
          telefono?: string | null
          es_principal?: boolean
          creado_at?: string
          actualizado_at?: string
          eliminado_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sedes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
      solicitudes_datos: {
        Row: {
          id: string
          org_id: string
          paciente_id: string | null
          tipo: Database["public"]["Enums"]["tipo_solicitud"]
          solicitante: string
          email: string | null
          telefono: string | null
          identidad_verificada_at: string | null
          metodo_verificacion: string | null
          estado: Database["public"]["Enums"]["estado_solicitud"]
          detalle: string | null
          resolucion: string | null
          export_url: string | null
          recibida_at: string
          vence_at: string
          atendida_at: string | null
          gestionada_por: string | null
        }
        Insert: {
          id?: string
          org_id: string
          paciente_id?: string | null
          tipo: Database["public"]["Enums"]["tipo_solicitud"]
          solicitante: string
          email?: string | null
          telefono?: string | null
          identidad_verificada_at?: string | null
          metodo_verificacion?: string | null
          estado?: Database["public"]["Enums"]["estado_solicitud"]
          detalle?: string | null
          resolucion?: string | null
          export_url?: string | null
          recibida_at?: string
          vence_at?: string
          atendida_at?: string | null
          gestionada_por?: string | null
        }
        Update: {
          id?: string
          org_id?: string
          paciente_id?: string | null
          tipo?: Database["public"]["Enums"]["tipo_solicitud"]
          solicitante?: string
          email?: string | null
          telefono?: string | null
          identidad_verificada_at?: string | null
          metodo_verificacion?: string | null
          estado?: Database["public"]["Enums"]["estado_solicitud"]
          detalle?: string | null
          resolucion?: string | null
          export_url?: string | null
          recibida_at?: string
          vence_at?: string
          atendida_at?: string | null
          gestionada_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitudes_datos_gestionada_por_fkey"
            columns: ["gestionada_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_datos_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_datos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          }
        ]
      }
      suscripciones: {
        Row: {
          org_id: string
          plan_codigo: string
          estado: Database["public"]["Enums"]["estado_suscripcion"]
          periodicidad: string
          prueba_termina_at: string | null
          periodo_inicio: string
          periodo_fin: string
          proveedor: Database["public"]["Enums"]["proveedor_pago"]
          proveedor_cliente_id: string | null
          proveedor_suscripcion_id: string | null
          ultimos_digitos: string | null
          intentos_cobro: number
          cancelar_al_fin: boolean
          cancelada_at: string | null
          creado_at: string
          actualizado_at: string
          notas_internas: string | null
        }
        Insert: {
          org_id: string
          plan_codigo: string
          estado?: Database["public"]["Enums"]["estado_suscripcion"]
          periodicidad?: string
          prueba_termina_at?: string | null
          periodo_inicio?: string
          periodo_fin?: string
          proveedor?: Database["public"]["Enums"]["proveedor_pago"]
          proveedor_cliente_id?: string | null
          proveedor_suscripcion_id?: string | null
          ultimos_digitos?: string | null
          intentos_cobro?: number
          cancelar_al_fin?: boolean
          cancelada_at?: string | null
          creado_at?: string
          actualizado_at?: string
          notas_internas?: string | null
        }
        Update: {
          org_id?: string
          plan_codigo?: string
          estado?: Database["public"]["Enums"]["estado_suscripcion"]
          periodicidad?: string
          prueba_termina_at?: string | null
          periodo_inicio?: string
          periodo_fin?: string
          proveedor?: Database["public"]["Enums"]["proveedor_pago"]
          proveedor_cliente_id?: string | null
          proveedor_suscripcion_id?: string | null
          ultimos_digitos?: string | null
          intentos_cobro?: number
          cancelar_al_fin?: boolean
          cancelada_at?: string | null
          creado_at?: string
          actualizado_at?: string
          notas_internas?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suscripciones_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suscripciones_plan_codigo_fkey"
            columns: ["plan_codigo"]
            isOneToOne: false
            referencedRelation: "planes"
            referencedColumns: ["codigo"]
          }
        ]
      }
      tratamientos: {
        Row: {
          id: string
          org_id: string | null
          nombre: string
          finalidad: string
          base_legal: string
          categorias: string[]
          datos_sensibles: boolean
          encargados: string[]
          meses_retencion: number | null
          transferencia_internacional: boolean
          requiere_evaluacion: boolean
          evaluacion_url: string | null
          creado_at: string
          actualizado_at: string
        }
        Insert: {
          id?: string
          org_id?: string | null
          nombre: string
          finalidad: string
          base_legal: string
          categorias: string[]
          datos_sensibles?: boolean
          encargados?: string[]
          meses_retencion?: number | null
          transferencia_internacional?: boolean
          requiere_evaluacion?: boolean
          evaluacion_url?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Update: {
          id?: string
          org_id?: string | null
          nombre?: string
          finalidad?: string
          base_legal?: string
          categorias?: string[]
          datos_sensibles?: boolean
          encargados?: string[]
          meses_retencion?: number | null
          transferencia_internacional?: boolean
          requiere_evaluacion?: boolean
          evaluacion_url?: string | null
          creado_at?: string
          actualizado_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tratamientos_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizaciones"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      actividad: {
        Row: {
          tipo: string | null
          id: string | null
          org_id: string | null
          cuando: string | null
          estado: string | null
          quien: string | null
          detalle: string | null
          origen: string | null
        }
        Relationships: []
      }
      audiencia_marketing: {
        Row: {
          id: string | null
          org_id: string | null
          nombre: string | null
          apellido: string | null
          rut: string | null
          fecha_nacimiento: string | null
          email: string | null
          telefono: string | null
          telefono_crudo: string | null
          etapa: Database["public"]["Enums"]["etapa_paciente"] | null
          origen: Database["public"]["Enums"]["origen_paciente"] | null
          sede_id: string | null
          responsable_id: string | null
          notas: string | null
          resumen_ia: string | null
          visto_at: string | null
          creado_at: string | null
          actualizado_at: string | null
          eliminado_at: string | null
        }
        Relationships: []
      }
      pacientes_con_segmento: {
        Row: {
          id: string | null
          org_id: string | null
          nombre: string | null
          apellido: string | null
          rut: string | null
          fecha_nacimiento: string | null
          email: string | null
          telefono: string | null
          telefono_crudo: string | null
          etapa: Database["public"]["Enums"]["etapa_paciente"] | null
          origen: Database["public"]["Enums"]["origen_paciente"] | null
          sede_id: string | null
          responsable_id: string | null
          notas: string | null
          resumen_ia: string | null
          visto_at: string | null
          creado_at: string | null
          actualizado_at: string | null
          eliminado_at: string | null
          segmento: Database["public"]["Enums"]["segmento_paciente"] | null
        }
        Relationships: []
      }
      panel_suscripciones: {
        Row: {
          org_id: string | null
          nombre: string | null
          slug: string | null
          vertical: Database["public"]["Enums"]["vertical"] | null
          clinica_desde: string | null
          plan_codigo: string | null
          estado: Database["public"]["Enums"]["estado_suscripcion"] | null
          proveedor: Database["public"]["Enums"]["proveedor_pago"] | null
          periodo_fin: string | null
          notas_internas: string | null
          vencida: boolean | null
          restante: unknown | null
          precio_mensual: number | null
          usuarios: number | null
          pagos_por_revisar: number | null
          ultimo_pago: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      ajustar_suscripcion: {
        Args: { p_org: string; p_plan?: string; p_estado?: Database["public"]["Enums"]["estado_suscripcion"]; p_hasta?: string; p_notas?: string }
        Returns: Database["public"]["Tables"]["suscripciones"]["Row"]
      }
      anonimizar_paciente: {
        Args: { p_paciente: string; p_motivo: string }
        Returns: undefined
      }
      buscar_pacientes: {
        Args: { p_texto: string; p_limite?: number }
        Returns: Database["public"]["Tables"]["pacientes"]["Row"][]
      }
      confirmar_pago: {
        Args: { p_pago_id: string; p_notas?: string }
        Returns: Database["public"]["Tables"]["suscripciones"]["Row"]
      }
      contexto_asistente: {
        Args: { p_org: string }
        Returns: Json
      }
      crear_organizacion: {
        Args: { p_razon_social: string; p_nombre: string; p_slug: string; p_vertical?: Database["public"]["Enums"]["vertical"]; p_rut?: string }
        Returns: Database["public"]["Tables"]["organizaciones"]["Row"]
      }
      exportar_paciente: {
        Args: { p_paciente: string }
        Returns: Json
      }
      guardar_token: {
        Args: { p_canal: string; p_token: string }
        Returns: string
      }
      horarios_disponibles: {
        Args: { p_org: string; p_prestacion_id: string; p_desde: string; p_hasta: string; p_profesional_id?: string; p_sede_id?: string }
        Returns: { inicio: string; fin: string; profesional_id: string }[]
      }
      horarios_disponibles_org: {
        Args: { p_org: string; p_prestacion_id: string; p_desde: string; p_hasta: string }
        Returns: { inicio: string; fin: string; profesional_id: string }[]
      }
      marcar_vencidas: {
        Args: Record<string, never>
        Returns: number
      }
      progreso_puesta_en_marcha: {
        Args: { p_org: string }
        Returns: Json
      }
      puede: {
        Args: { p_org: string; p_clave: string }
        Returns: Json
      }
      registrar_consumo: {
        Args: { p_org: string; p_clave: string; p_delta?: number }
        Returns: number
      }
      reservar_hora: {
        Args: { p_org: string; p_paciente_id: string; p_prestacion_id: string; p_profesional_id: string; p_sede_id: string; p_inicio: string; p_canal?: Database["public"]["Enums"]["canal_reserva"]; p_notas?: string }
        Returns: Json
      }
      token_de_canal: {
        Args: { p_canal: string }
        Returns: string
      }
    }
    Enums: {
      canal_reserva: "app" | "whatsapp" | "web" | "telefono" | "presencial"
      categoria_plantilla: "UTILITY" | "MARKETING" | "AUTHENTICATION"
      direccion_mensaje: "entrante" | "saliente"
      emisor_mensaje: "paciente" | "equipo" | "ia" | "sistema"
      estado_borrador: "pendiente" | "aceptado" | "editado" | "descartado" | "caducado"
      estado_campana: "borrador" | "programada" | "enviando" | "enviada" | "cancelada" | "fallida"
      estado_canal: "pendiente" | "conectado" | "desconectado" | "error"
      estado_cita: "pendiente" | "confirmada" | "llego" | "atendida" | "no_asistio" | "cancelada"
      estado_conversacion: "abierta" | "pospuesta" | "cerrada"
      estado_destinatario: "pendiente" | "enviado" | "entregado" | "leido" | "respondio" | "fallido" | "sin_consentimiento"
      estado_factura: "abierta" | "pagada" | "anulada" | "incobrable"
      estado_mensaje: "en_cola" | "enviado" | "entregado" | "leido" | "fallido"
      estado_miembro: "activo" | "invitado" | "suspendido"
      estado_pago: "pendiente" | "confirmado" | "rechazado" | "reembolsado"
      estado_plantilla: "pendiente" | "aprobada" | "rechazada" | "pausada"
      estado_recordatorio: "programado" | "enviado" | "fallido" | "omitido" | "cancelado"
      estado_solicitud: "recibida" | "verificando" | "en_proceso" | "atendida" | "rechazada"
      estado_suscripcion: "prueba" | "activa" | "morosa" | "pausada" | "cancelada"
      etapa_paciente: "contacto" | "interesado" | "paciente" | "inactivo" | "bloqueado"
      gravedad_incidente: "baja" | "media" | "alta" | "critica"
      motivo_escalada: "urgencia_clinica" | "reclamo" | "peticion_humano" | "fuera_de_alcance"
      origen_paciente: "whatsapp" | "instagram" | "web" | "email" | "telefono" | "presencial" | "derivacion" | "importacion" | "otro"
      proposito_consentimiento: "mensajes_servicio" | "marketing" | "datos_salud" | "procesamiento_ia"
      proveedor_canal: "meta_cloud" | "instagram" | "email"
      proveedor_pago: "manual" | "fintoc" | "mercadopago"
      rol_miembro: "propietario" | "admin" | "agente" | "lectura"
      segmento_paciente: "nuevo" | "recurrente" | "frecuente" | "ocasional" | "inactivo"
      tipo_nota: "general" | "clinica" | "administrativa"
      tipo_solicitud: "acceso" | "rectificacion" | "cancelacion" | "oposicion" | "portabilidad"
      vertical: "dental" | "estetica" | "otro"
      via_consentimiento: "optin_whatsapp" | "formulario_web" | "firma_presencial" | "importacion" | "otro"
    }
    CompositeTypes: { [_ in never]: never }
  }
};

export type Tabla<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type Nueva<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type Enum<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];

