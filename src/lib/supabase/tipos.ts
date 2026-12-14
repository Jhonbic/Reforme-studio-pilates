export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      // Escrito a mano (migración 20261121120000_actividad_reservas).
      actividad_reservas: {
        Row: {
          anterior_clase_id: string | null;
          anterior_fecha: string | null;
          anterior_hora: string | null;
          clase_fecha: string;
          clase_hora: string;
          clase_id: string | null;
          clase_tipo: Database["public"]["Enums"]["tipo_clase"];
          cliente_id: string;
          cliente_nombre: string;
          creado_en: string;
          detalle: string | null;
          hecho_por: string | null;
          hecho_por_nombre: string | null;
          id: string;
          origen: Database["public"]["Enums"]["origen_movimiento"];
          tipo: Database["public"]["Enums"]["movimiento_reserva"];
          transaccion: number;
        };
        ComputedFields: never;
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      // Escrito a mano (migración 20261121120000_actividad_reservas).
      actividad_vista: {
        Row: { cuenta_id: string; visto_hasta: string };
        ComputedFields: never;
        Insert: { cuenta_id: string; visto_hasta?: string };
        Update: { cuenta_id?: string; visto_hasta?: string };
        Relationships: [];
      };
      ajustes: {
        Row: {
          agenda_generada_hasta: string | null;
          horas_para_cancelar: number;
          id: boolean;
          meta_clientes: number;
          semanas_por_delante: number;
        };
        ComputedFields: never;
        Insert: {
          agenda_generada_hasta?: string | null;
          horas_para_cancelar?: number;
          id?: boolean;
          meta_clientes?: number;
          semanas_por_delante?: number;
        };
        Update: {
          agenda_generada_hasta?: string | null;
          horas_para_cancelar?: number;
          id?: boolean;
          meta_clientes?: number;
          semanas_por_delante?: number;
        };
        Relationships: [];
      };
      // Escrito a mano (migración 20261108150000_campana_planes).
      campana_planes_excluidos: {
        Row: { campana_id: string; plan_id: string };
        ComputedFields: never;
        Insert: { campana_id: string; plan_id: string };
        Update: { campana_id?: string; plan_id?: string };
        Relationships: [
          {
            foreignKeyName: "campana_planes_excluidos_campana_id_fkey";
            columns: ["campana_id"];
            isOneToOne: false;
            referencedRelation: "campanas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campana_planes_excluidos_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "planes";
            referencedColumns: ["id"];
          },
        ];
      };
      campana_tramos: {
        Row: {
          campana_id: string;
          cupos: number;
          descuento_pct: number;
          orden: number;
        };
        ComputedFields: never;
        Insert: {
          campana_id: string;
          cupos: number;
          descuento_pct: number;
          orden: number;
        };
        Update: {
          campana_id?: string;
          cupos?: number;
          descuento_pct?: number;
          orden?: number;
        };
        Relationships: [
          {
            foreignKeyName: "campana_tramos_campana_id_fkey";
            columns: ["campana_id"];
            isOneToOne: false;
            referencedRelation: "campanas";
            referencedColumns: ["id"];
          },
        ];
      };
      campanas: {
        Row: {
          cerrada: boolean;
          creada_en: string;
          desde: string;
          hasta: string;
          id: string;
          inicio_membresias: string | null;
          nombre: string;
        };
        ComputedFields: never;
        Insert: {
          cerrada?: boolean;
          creada_en?: string;
          desde: string;
          hasta: string;
          id?: string;
          inicio_membresias?: string | null;
          nombre: string;
        };
        Update: {
          cerrada?: boolean;
          creada_en?: string;
          desde?: string;
          hasta?: string;
          id?: string;
          inicio_membresias?: string | null;
          nombre?: string;
        };
        Relationships: [];
      };
      clases: {
        Row: {
          cancelada: boolean;
          creado_en: string;
          cupos: number;
          duracion_min: number;
          fecha: string;
          franja_id: string | null;
          hora_inicio: string;
          id: string;
          instructora_id: string;
          instructora2_id: string | null;
          sala: string;
          tipo: Database["public"]["Enums"]["tipo_clase"];
        };
        ComputedFields: never;
        Insert: {
          cancelada?: boolean;
          creado_en?: string;
          cupos: number;
          duracion_min: number;
          fecha: string;
          franja_id?: string | null;
          hora_inicio: string;
          id?: string;
          instructora_id: string;
          instructora2_id?: string | null;
          sala: string;
          tipo: Database["public"]["Enums"]["tipo_clase"];
        };
        Update: {
          cancelada?: boolean;
          creado_en?: string;
          cupos?: number;
          duracion_min?: number;
          fecha?: string;
          franja_id?: string | null;
          hora_inicio?: string;
          id?: string;
          instructora_id?: string;
          instructora2_id?: string | null;
          sala?: string;
          tipo?: Database["public"]["Enums"]["tipo_clase"];
        };
        Relationships: [
          {
            foreignKeyName: "clases_franja_id_fkey";
            columns: ["franja_id"];
            isOneToOne: false;
            referencedRelation: "horario_semanal";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "clases_instructora_id_fkey";
            columns: ["instructora_id"];
            isOneToOne: false;
            referencedRelation: "equipo";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "clases_instructora2_id_fkey";
            columns: ["instructora2_id"];
            isOneToOne: false;
            referencedRelation: "equipo";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "clases_sala_fkey";
            columns: ["sala"];
            isOneToOne: false;
            referencedRelation: "salas";
            referencedColumns: ["id"];
          },
        ];
      };
      clientes: {
        Row: {
          acepta_terminos: boolean;
          acudiente_identificacion: string | null;
          acudiente_nombre: string | null;
          acudiente_telefono: string | null;
          alta: string;
          baja: string | null;
          baja_motivo: string | null;
          correo: string | null;
          creado_en: string;
          cuenta_id: string | null;
          direccion: string | null;
          emergencia_nombre: string | null;
          emergencia_telefono: string | null;
          eps: string | null;
          fecha_nacimiento: string | null;
          id: string;
          identificacion: string;
          nombre: string;
          telefono: string | null;
          tipo_identificacion: Database["public"]["Enums"]["tipo_identificacion"];
          ultima_asistencia: string | null;
        };
        ComputedFields: never;
        Insert: {
          acepta_terminos?: boolean;
          acudiente_identificacion?: string | null;
          acudiente_nombre?: string | null;
          acudiente_telefono?: string | null;
          alta?: string;
          baja?: string | null;
          baja_motivo?: string | null;
          correo?: string | null;
          creado_en?: string;
          cuenta_id?: string | null;
          direccion?: string | null;
          emergencia_nombre?: string | null;
          emergencia_telefono?: string | null;
          eps?: string | null;
          fecha_nacimiento?: string | null;
          id?: string;
          identificacion: string;
          nombre: string;
          telefono?: string | null;
          tipo_identificacion?: Database["public"]["Enums"]["tipo_identificacion"];
          ultima_asistencia?: string | null;
        };
        Update: {
          acepta_terminos?: boolean;
          acudiente_identificacion?: string | null;
          acudiente_nombre?: string | null;
          acudiente_telefono?: string | null;
          alta?: string;
          baja?: string | null;
          baja_motivo?: string | null;
          correo?: string | null;
          creado_en?: string;
          cuenta_id?: string | null;
          direccion?: string | null;
          emergencia_nombre?: string | null;
          emergencia_telefono?: string | null;
          eps?: string | null;
          fecha_nacimiento?: string | null;
          id?: string;
          identificacion?: string;
          nombre?: string;
          telefono?: string | null;
          tipo_identificacion?: Database["public"]["Enums"]["tipo_identificacion"];
          ultima_asistencia?: string | null;
        };
        Relationships: [];
      };
      dias_cerrados: {
        Row: {
          fecha: string;
          motivo: string;
        };
        ComputedFields: never;
        Insert: {
          fecha: string;
          motivo: string;
        };
        Update: {
          fecha?: string;
          motivo?: string;
        };
        Relationships: [];
      };
      equipo: {
        Row: {
          activo: boolean;
          alta: string;
          clases_semana: number;
          correo: string;
          cuenta_id: string | null;
          id: string;
          nombre: string;
          rol: Database["public"]["Enums"]["rol_equipo"];
          telefono: string | null;
        };
        ComputedFields: never;
        Insert: {
          activo?: boolean;
          alta?: string;
          clases_semana?: number;
          correo: string;
          cuenta_id?: string | null;
          id?: string;
          nombre: string;
          rol: Database["public"]["Enums"]["rol_equipo"];
          telefono?: string | null;
        };
        Update: {
          activo?: boolean;
          alta?: string;
          clases_semana?: number;
          correo?: string;
          cuenta_id?: string | null;
          id?: string;
          nombre?: string;
          rol?: Database["public"]["Enums"]["rol_equipo"];
          telefono?: string | null;
        };
        Relationships: [];
      };
      por_cobrar: {
        Row: {
          anotado: string;
          categoria: Database["public"]["Enums"]["categoria_ingreso"];
          cobrado_en: string | null;
          creado_en: string;
          detalle: string | null;
          id: string;
          importe: number;
          ingreso_id: string | null;
          nombre: string;
          pagara_el: string | null;
          registrado_por: string | null;
        };
        ComputedFields: never;
        Insert: {
          anotado?: string;
          categoria?: Database["public"]["Enums"]["categoria_ingreso"];
          cobrado_en?: string | null;
          creado_en?: string;
          detalle?: string | null;
          id?: string;
          importe: number;
          ingreso_id?: string | null;
          nombre: string;
          pagara_el?: string | null;
          registrado_por?: string | null;
        };
        Update: {
          anotado?: string;
          categoria?: Database["public"]["Enums"]["categoria_ingreso"];
          cobrado_en?: string | null;
          creado_en?: string;
          detalle?: string | null;
          id?: string;
          importe?: number;
          ingreso_id?: string | null;
          nombre?: string;
          pagara_el?: string | null;
          registrado_por?: string | null;
        };
        Relationships: [];
      };
      ingresos: {
        Row: {
          categoria: Database["public"]["Enums"]["categoria_ingreso"];
          creado_en: string;
          detalle: string | null;
          fecha: string;
          id: string;
          importe: number;
          metodo: Database["public"]["Enums"]["metodo_pago"];
          registrado_por: string | null;
        };
        ComputedFields: never;
        Insert: {
          categoria: Database["public"]["Enums"]["categoria_ingreso"];
          creado_en?: string;
          detalle?: string | null;
          fecha: string;
          id?: string;
          importe: number;
          metodo: Database["public"]["Enums"]["metodo_pago"];
          registrado_por?: string | null;
        };
        Update: {
          categoria?: Database["public"]["Enums"]["categoria_ingreso"];
          creado_en?: string;
          detalle?: string | null;
          fecha?: string;
          id?: string;
          importe?: number;
          metodo?: Database["public"]["Enums"]["metodo_pago"];
          registrado_por?: string | null;
        };
        Relationships: [];
      };
      gastos: {
        Row: {
          categoria: Database["public"]["Enums"]["categoria_gasto"];
          comprobante_path: string | null;
          concepto: string;
          creado_en: string;
          fecha: string;
          id: string;
          importe: number;
          metodo: Database["public"]["Enums"]["metodo_pago"];
          registrado_por: string | null;
        };
        ComputedFields: never;
        Insert: {
          categoria: Database["public"]["Enums"]["categoria_gasto"];
          comprobante_path?: string | null;
          concepto: string;
          creado_en?: string;
          fecha: string;
          id?: string;
          importe: number;
          metodo: Database["public"]["Enums"]["metodo_pago"];
          registrado_por?: string | null;
        };
        Update: {
          categoria?: Database["public"]["Enums"]["categoria_gasto"];
          comprobante_path?: string | null;
          concepto?: string;
          creado_en?: string;
          fecha?: string;
          id?: string;
          importe?: number;
          metodo?: Database["public"]["Enums"]["metodo_pago"];
          registrado_por?: string | null;
        };
        Relationships: [];
      };
      horario_semanal: {
        Row: {
          activa: boolean;
          cupos: number | null;
          desde: string | null;
          dia: number;
          duracion_min: number;
          hasta: string | null;
          hora_inicio: string;
          id: string;
          instructora_id: string | null;
          instructora2_id: string | null;
          sala: string;
        };
        ComputedFields: never;
        Insert: {
          activa?: boolean;
          cupos?: number | null;
          desde?: string | null;
          dia: number;
          duracion_min?: number;
          hasta?: string | null;
          hora_inicio: string;
          id?: string;
          instructora_id?: string | null;
          instructora2_id?: string | null;
          sala: string;
        };
        Update: {
          activa?: boolean;
          cupos?: number | null;
          desde?: string | null;
          dia?: number;
          duracion_min?: number;
          hasta?: string | null;
          hora_inicio?: string;
          id?: string;
          instructora_id?: string | null;
          instructora2_id?: string | null;
          sala?: string;
        };
        Relationships: [
          {
            foreignKeyName: "horario_semanal_instructora_id_fkey";
            columns: ["instructora_id"];
            isOneToOne: false;
            referencedRelation: "equipo";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "horario_semanal_instructora2_id_fkey";
            columns: ["instructora2_id"];
            isOneToOne: false;
            referencedRelation: "equipo";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "horario_semanal_sala_fkey";
            columns: ["sala"];
            isOneToOne: false;
            referencedRelation: "salas";
            referencedColumns: ["id"];
          },
        ];
      };
      intentos_registro: {
        Row: {
          creado_en: string;
          id: number;
          ip_hash: string;
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          id?: never;
          ip_hash: string;
        };
        Update: {
          creado_en?: string;
          id?: never;
          ip_hash?: string;
        };
        Relationships: [];
      };
      lista_espera: {
        Row: {
          clase_id: string;
          cliente_id: string;
          creado_en: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          clase_id: string;
          cliente_id: string;
          creado_en?: string;
          id?: string;
        };
        Update: {
          clase_id?: string;
          cliente_id?: string;
          creado_en?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lista_espera_clase_id_fkey";
            columns: ["clase_id"];
            isOneToOne: false;
            referencedRelation: "clases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lista_espera_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lista_espera_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes_vigentes";
            referencedColumns: ["id"];
          },
        ];
      };
      membresias: {
        Row: {
          campana_id: string | null;
          campana_pct: number | null;
          clases_mat: number;
          clases_reformer: number;
          cliente_id: string;
          creado_en: string;
          id: string;
          importe: number;
          inicio: string;
          plan_id: string;
          vencimiento: string;
        };
        ComputedFields: never;
        Insert: {
          campana_id?: string | null;
          campana_pct?: number | null;
          clases_mat: number;
          clases_reformer: number;
          cliente_id: string;
          creado_en?: string;
          id?: string;
          importe: number;
          inicio: string;
          plan_id: string;
          vencimiento: string;
        };
        Update: {
          campana_id?: string | null;
          campana_pct?: number | null;
          clases_mat?: number;
          clases_reformer?: number;
          cliente_id?: string;
          creado_en?: string;
          id?: string;
          importe?: number;
          inicio?: string;
          plan_id?: string;
          vencimiento?: string;
        };
        Relationships: [
          {
            foreignKeyName: "membresias_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "membresias_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes_vigentes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "membresias_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "planes";
            referencedColumns: ["id"];
          },
        ];
      };
      pagos: {
        Row: {
          cliente_id: string;
          corregido_en: string | null;
          corregido_motivo: string | null;
          corregido_por: string | null;
          creado_en: string;
          fecha: string;
          id: string;
          importe: number;
          importe_original: number | null;
          membresia_id: string | null;
          metodo: Database["public"]["Enums"]["metodo_pago"];
        };
        ComputedFields: never;
        Insert: {
          corregido_en?: string | null;
          corregido_motivo?: string | null;
          corregido_por?: string | null;
          importe_original?: number | null;
          cliente_id: string;
          creado_en?: string;
          fecha: string;
          id?: string;
          importe: number;
          membresia_id?: string | null;
          metodo: Database["public"]["Enums"]["metodo_pago"];
        };
        Update: {
          corregido_en?: string | null;
          corregido_motivo?: string | null;
          corregido_por?: string | null;
          importe_original?: number | null;
          cliente_id?: string;
          creado_en?: string;
          fecha?: string;
          id?: string;
          importe?: number;
          membresia_id?: string | null;
          metodo?: Database["public"]["Enums"]["metodo_pago"];
        };
        Relationships: [
          {
            foreignKeyName: "pagos_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pagos_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes_vigentes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pagos_membresia_id_fkey";
            columns: ["membresia_id"];
            isOneToOne: false;
            referencedRelation: "membresias";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pagos_membresia_id_fkey";
            columns: ["membresia_id"];
            isOneToOne: false;
            referencedRelation: "membresias_pendientes";
            referencedColumns: ["membresia_id"];
          },
        ];
      };
      perfiles: {
        Row: {
          creado_en: string;
          id: string;
          nombre: string;
          rol: Database["public"]["Enums"]["rol_equipo"];
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          id: string;
          nombre: string;
          rol?: Database["public"]["Enums"]["rol_equipo"];
        };
        Update: {
          creado_en?: string;
          id?: string;
          nombre?: string;
          rol?: Database["public"]["Enums"]["rol_equipo"];
        };
        Relationships: [];
      };
      planes: {
        Row: {
          actualizado_en: string;
          caracteristicas: string[];
          clases_incluidas: number | null;
          clases_mat: number;
          clases_reformer: number;
          creado_en: string;
          descripcion: string;
          destacado: boolean;
          descuento_hasta: string | null;
          descuento_pct: number | null;
          id: string;
          modalidad: Database["public"]["Enums"]["modalidad_plan"];
          nombre: string;
          precio: number;
          se_vende: boolean;
          vigencia_dias: number;
        };
        ComputedFields: never;
        Insert: {
          actualizado_en?: string;
          caracteristicas?: string[];
          clases_incluidas?: never;
          clases_mat?: number;
          clases_reformer?: number;
          creado_en?: string;
          descripcion?: string;
          destacado?: boolean;
          descuento_hasta?: string | null;
          descuento_pct?: number | null;
          id?: string;
          modalidad?: Database["public"]["Enums"]["modalidad_plan"];
          nombre: string;
          precio: number;
          se_vende?: boolean;
          vigencia_dias: number;
        };
        Update: {
          actualizado_en?: string;
          caracteristicas?: string[];
          clases_incluidas?: never;
          clases_mat?: number;
          clases_reformer?: number;
          creado_en?: string;
          descripcion?: string;
          destacado?: boolean;
          descuento_hasta?: string | null;
          descuento_pct?: number | null;
          id?: string;
          modalidad?: Database["public"]["Enums"]["modalidad_plan"];
          nombre?: string;
          precio?: number;
          se_vende?: boolean;
          vigencia_dias?: number;
        };
        Relationships: [];
      };
      presupuestos: {
        Row: {
          categoria: Database["public"]["Enums"]["categoria_gasto"];
          importe: number;
          mes: string;
        };
        ComputedFields: never;
        Insert: {
          categoria: Database["public"]["Enums"]["categoria_gasto"];
          importe: number;
          mes: string;
        };
        Update: {
          categoria?: Database["public"]["Enums"]["categoria_gasto"];
          importe?: number;
          mes?: string;
        };
        Relationships: [];
      };
      reservas: {
        Row: {
          asistencia: Database["public"]["Enums"]["asistencia"] | null;
          asistencia_marcada_en: string | null;
          asistencia_marcada_por: string | null;
          clase_id: string;
          cliente_id: string;
          creado_en: string;
          id: string;
          membresia_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          asistencia?: Database["public"]["Enums"]["asistencia"] | null;
          asistencia_marcada_en?: string | null;
          asistencia_marcada_por?: string | null;
          clase_id: string;
          cliente_id: string;
          creado_en?: string;
          id?: string;
          membresia_id?: string | null;
        };
        Update: {
          asistencia?: Database["public"]["Enums"]["asistencia"] | null;
          asistencia_marcada_en?: string | null;
          asistencia_marcada_por?: string | null;
          clase_id?: string;
          cliente_id?: string;
          creado_en?: string;
          id?: string;
          membresia_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reservas_clase_id_fkey";
            columns: ["clase_id"];
            isOneToOne: false;
            referencedRelation: "clases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservas_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservas_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes_vigentes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservas_membresia_id_fkey";
            columns: ["membresia_id"];
            isOneToOne: false;
            referencedRelation: "membresias";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservas_membresia_id_fkey";
            columns: ["membresia_id"];
            isOneToOne: false;
            referencedRelation: "membresias_pendientes";
            referencedColumns: ["membresia_id"];
          },
        ];
      };
      salas: {
        Row: {
          capacidad: number;
          id: string;
          nombre: string;
        };
        ComputedFields: never;
        Insert: {
          capacidad: number;
          id: string;
          nombre: string;
        };
        Update: {
          capacidad?: number;
          id?: string;
          nombre?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      clientes_vigentes: {
        Row: {
          alta: string | null;
          baja: string | null;
          correo: string | null;
          estado: Database["public"]["Enums"]["estado_membresia"] | null;
          id: string | null;
          identificacion: string | null;
          importe_renovacion: number | null;
          nombre: string | null;
          plan: string | null;
          telefono: string | null;
          tipo_identificacion: Database["public"]["Enums"]["tipo_identificacion"] | null;
          ultima_asistencia: string | null;
          vencimiento: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      membresias_pendientes: {
        Row: {
          cliente_id: string | null;
          importe: number | null;
          inicio: string | null;
          membresia_id: string | null;
          nombre: string | null;
          pagado: number | null;
          pendiente: number | null;
          plan: string | null;
          telefono: string | null;
          vencimiento: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "membresias_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "membresias_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes_vigentes";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      // Escrito a mano (migración 20261121120000_actividad_reservas).
      actividad_sin_ver: { Args: Record<PropertyKey, never>; Returns: number };
      marcar_actividad_vista: { Args: Record<PropertyKey, never>; Returns: string };
      // Escrito a mano (migración 20261108140000_mis_datos).
      actualizar_mis_datos: {
        Args: {
          p_direccion: string;
          p_emergencia_nombre: string;
          p_emergencia_telefono: string;
          p_eps: string;
          p_telefono: string;
        };
        Returns: undefined;
      };
      agenda_cliente: {
        Args: { p_desde: string; p_hasta: string };
        Returns: {
          cupos: number;
          disponibles: number;
          duracion_min: number;
          fecha: string;
          hora_inicio: string;
          id: string;
          instructora: string;
          puesto_espera: number;
          reservada: boolean;
          reservas: number;
          tipo: Database["public"]["Enums"]["tipo_clase"];
        }[];
      };
      cambiar_rol_equipo: {
        Args: { p_equipo: string; p_rol: Database["public"]["Enums"]["rol_equipo"] };
        Returns: undefined;
      };
      cancelar_mi_reserva: { Args: { p_clase: string }; Returns: undefined };
      clases_usadas: {
        Args: { p_membresia: string; p_tipo: Database["public"]["Enums"]["tipo_clase"] };
        Returns: number;
      };
      copiar_dia_horario: { Args: { p_desde: number; p_dias: number[] }; Returns: number };
      crear_clase_semanal: {
        Args: {
          p_cupos: number;
          p_duracion: number;
          p_fecha: string;
          p_hasta: string;
          p_hora: string;
          p_instructora: string;
          /** Segunda instructora, opcional (20261114120000). */
          p_instructora2?: string | null;
          p_sala: string;
        };
        Returns: Json;
      };
      crear_clases_de_horario: {
        Args: { p_desde: string; p_franja?: string; p_hasta: string };
        Returns: number;
      };
      dar_de_baja: { Args: { p_cliente: string; p_motivo: string }; Returns: Json };
      disponibles_para: {
        Args: { p_fecha: string; p_tipo: Database["public"]["Enums"]["tipo_clase"] };
        Returns: {
          cliente_id: string;
          disponibles: number;
        }[];
      };
      editar_clase_semanal: {
        Args: {
          p_cupos: number;
          p_duracion: number;
          p_franja: string;
          p_hasta: string;
          p_instructora: string;
          /** Segunda instructora, opcional (20261114120000). */
          p_instructora2?: string | null;
        };
        Returns: Json;
      };
      es_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      es_mostrador: { Args: Record<PropertyKey, never>; Returns: boolean };
      estado_campana: {
        Args: { p_fecha?: string };
        Returns: {
          campana_id: string;
          desde: string;
          hasta: string;
          inicio_membresias: string | null;
          meta: number;
          nombre: string;
          /** Planes que no entran en la campaña (20261108150000). */
          planes_excluidos: string[];
          quedan_en_tramo: number | null;
          tramo_orden: number | null;
          tramo_pct: number | null;
          vendidas: number;
        }[];
      };
      estado_de_membresia: {
        Args: { p_hoy?: string; p_ultima_asistencia: string; p_vencimiento: string };
        Returns: Database["public"]["Enums"]["estado_membresia"];
      };
      extender_agenda: { Args: Record<PropertyKey, never>; Returns: number };
      extender_agenda_interna: { Args: Record<PropertyKey, never>; Returns: number };
      guardar_campana: {
        Args: {
          p_desde: string;
          p_hasta: string;
          p_id: string | null;
          p_excluidos?: string[];
          p_inicio: string | null;
          p_nombre: string;
          p_tramos: Json;
        };
        Returns: string;
      };
      vino_sin_reservar: {
        Args: { p_clase: string; p_cliente: string };
        Returns: string;
      };
      marcar_asistencia: {
        Args: { p_asistencia: Database["public"]["Enums"]["asistencia"]; p_reserva: string };
        Returns: undefined;
      };
      membresia_para: {
        Args: {
          p_cliente: string;
          p_fecha: string;
          p_tipo: Database["public"]["Enums"]["tipo_clase"];
        };
        Returns: string;
      };
      mi_cliente_id: { Args: Record<PropertyKey, never>; Returns: string };
      mi_equipo_id: { Args: Record<PropertyKey, never>; Returns: string };
      // Escrito a mano (migración 20261115120000_instructora_sin_clientes).
      nombres_en_mis_clases: {
        Args: { p_desde: string; p_hasta: string };
        Returns: { clase_id: string; cliente_id: string; nombre: string }[];
      };
      // Escrito a mano (migración 20261108120000_mi_historial).
      mi_historial: {
        Args: { p_desde: string; p_hasta: string };
        Returns: {
          asistencia: Database["public"]["Enums"]["asistencia"] | null;
          cancelada: boolean;
          duracion_min: number;
          fecha: string;
          hora_inicio: string;
          instructora: string;
          reserva_id: string;
          tipo: Database["public"]["Enums"]["tipo_clase"];
        }[];
      };
      /** Catálogo a la venta para la portada, también sin sesión (20261209120000). */
      planes_publicos: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          nombre: string;
          precio: number;
          vigencia_dias: number;
          modalidad: Database["public"]["Enums"]["modalidad_plan"];
          clases_reformer: number;
          clases_mat: number;
          descuento_pct: number | null;
          descuento_hasta: string | null;
          destacado: boolean;
          caracteristicas: string[];
        }[];
      };
      mi_rol: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["rol_equipo"];
      };
      mover_reserva: { Args: { p_clase: string; p_reserva: string }; Returns: undefined };
      promover_lista_espera: { Args: { p_clase: string }; Returns: number };
      quitar_clase_semanal: { Args: { p_franja: string }; Returns: Json };
      reactivar_cliente: { Args: { p_cliente: string }; Returns: undefined };
      cobrar_cuenta: {
        Args: {
          p_cuenta: string;
          p_fecha: string;
          p_metodo: Database["public"]["Enums"]["metodo_pago"];
        };
        Returns: string;
      };
      corregir_cobro: {
        Args: {
          p_fecha: string;
          p_importe: number;
          p_metodo: Database["public"]["Enums"]["metodo_pago"];
          p_motivo: string;
          p_pago: string;
        };
        Returns: undefined;
      };
      registrar_membresia: {
        Args: {
          p_al_acabar?: boolean;
          p_cliente: string;
          p_metodo: Database["public"]["Enums"]["metodo_pago"];
          p_plan: string;
        };
        Returns: string;
      };
      reprogramar_mi_reserva: { Args: { p_desde: string; p_hacia: string }; Returns: undefined };
      reservar_mi_clase: { Args: { p_clase: string }; Returns: undefined };
      saldo_clases: {
        Args: { p_cliente: string };
        Returns: {
          clases_mat: number;
          clases_reformer: number;
          inicio: string;
          membresia_id: string;
          modalidad: Database["public"]["Enums"]["modalidad_plan"];
          plan: string;
          usadas_mat: number;
          usadas_reformer: number;
          vencimiento: string;
        }[];
      };
      clientes_pocas_clases: {
        Args: { p_max?: number };
        Returns: {
          cliente_id: string;
          nombre: string;
          plan: string;
          quedan_mat: number;
          quedan_reformer: number;
          telefono: string | null;
          vencimiento: string;
        }[];
      };
      salir_lista_espera: { Args: { p_clase: string }; Returns: undefined };
      tiene_perfil: { Args: Record<PropertyKey, never>; Returns: boolean };
      unirme_lista_espera: { Args: { p_clase: string }; Returns: number };
    };
    Enums: {
      asistencia: "Asistió" | "No vino";
      categoria_gasto: "Arriendo" | "Nómina" | "Servicios" | "Mantenimiento" | "Marketing";
      categoria_ingreso: "Clase suelta" | "Otro";
      estado_membresia: "Activa" | "Por vencer" | "Vencida" | "Inactiva" | "Sin plan" | "De baja";
      metodo_pago: "Efectivo" | "Nequi" | "Transferencia" | "Tarjeta" | "Daviplata" | "Otro";
      modalidad_plan: "Mat" | "Reformer" | "Fusión";
      movimiento_reserva: "Reservó" | "Canceló" | "Cambió";
      origen_movimiento: "Cliente" | "Equipo" | "Lista de espera";
      rol_equipo: "Instructora" | "Administración" | "Recepción";
      tipo_clase: "Reformer" | "Mat" | "Privada";
      tipo_identificacion: "C.C." | "T.I." | "C.E." | "Pasaporte" | "R.C.";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      asistencia: ["Asistió", "No vino"],
      categoria_gasto: ["Arriendo", "Nómina", "Servicios", "Mantenimiento", "Marketing"],
      categoria_ingreso: ["Clase suelta", "Otro"],
      estado_membresia: ["Activa", "Por vencer", "Vencida", "Inactiva", "Sin plan", "De baja"],
      metodo_pago: ["Efectivo", "Nequi", "Transferencia", "Tarjeta", "Daviplata", "Otro"],
      modalidad_plan: ["Mat", "Reformer", "Fusión"],
      movimiento_reserva: ["Reservó", "Canceló", "Cambió"],
      origen_movimiento: ["Cliente", "Equipo", "Lista de espera"],
      rol_equipo: ["Instructora", "Administración", "Recepción"],
      tipo_clase: ["Reformer", "Mat", "Privada"],
      tipo_identificacion: ["C.C.", "T.I.", "C.E.", "Pasaporte", "R.C."],
    },
  },
} as const;
