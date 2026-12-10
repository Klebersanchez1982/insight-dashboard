export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      dashboard_cache: {
        Row: {
          body: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: NonNullable<Json>
          id: string
          updated_at?: string
        }
        Update: {
          body?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      lizy_com_audit: {
        Row: {
          em: string
          id: number
          ip: string | null
          motivo: string | null
          permitido: boolean
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          em?: string
          id?: never
          ip?: string | null
          motivo?: string | null
          permitido: boolean
          user_agent?: string | null
        }
        Update: {
          em?: string
          id?: never
          ip?: string | null
          motivo?: string | null
          permitido?: boolean
          user_agent?: string | null
        }
        Relationships: []
      }
      lizy_com_clientes: {
        Row: {
          ativos: number | null
          coletado_em: string
          empresa: string
          inativos: number | null
          novos: number | null
          periodo_fim: string | null
          periodo_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          ativos?: number | null
          coletado_em: string
          empresa: string
          inativos?: number | null
          novos?: number | null
          periodo_fim?: string | null
          periodo_inicio?: string | null
        }
        Update: {
          ativos?: number | null
          coletado_em?: string
          empresa?: string
          inativos?: number | null
          novos?: number | null
          periodo_fim?: string | null
          periodo_inicio?: string | null
        }
        Relationships: []
      }
      lizy_com_notas: {
        Row: {
          cliente: string | null
          coletado_em: string
          emissao: string | null
          empresa: string
          id_cliente: string | null
          id_externo: string
          situacao: string | null
          tipo: string | null
          valor: number | null
          vendedor: string | null
        }
        ComputedFields: never
        Insert: {
          cliente?: string | null
          coletado_em: string
          emissao?: string | null
          empresa: string
          id_cliente?: string | null
          id_externo: string
          situacao?: string | null
          tipo?: string | null
          valor?: number | null
          vendedor?: string | null
        }
        Update: {
          cliente?: string | null
          coletado_em?: string
          emissao?: string | null
          empresa?: string
          id_cliente?: string | null
          id_externo?: string
          situacao?: string | null
          tipo?: string | null
          valor?: number | null
          vendedor?: string | null
        }
        Relationships: []
      }
      lizy_com_orcamentos: {
        Row: {
          cliente: string | null
          coletado_em: string
          data_criacao: string | null
          data_finalizacao: string | null
          data_reprovacao: string | null
          data_venda: string | null
          empresa: string
          id_externo: string
          numero: string | null
          status: string | null
          tipo_orcamento: number | null
          valor: number | null
          vendedor: string | null
        }
        ComputedFields: never
        Insert: {
          cliente?: string | null
          coletado_em: string
          data_criacao?: string | null
          data_finalizacao?: string | null
          data_reprovacao?: string | null
          data_venda?: string | null
          empresa: string
          id_externo: string
          numero?: string | null
          status?: string | null
          tipo_orcamento?: number | null
          valor?: number | null
          vendedor?: string | null
        }
        Update: {
          cliente?: string | null
          coletado_em?: string
          data_criacao?: string | null
          data_finalizacao?: string | null
          data_reprovacao?: string | null
          data_venda?: string | null
          empresa?: string
          id_externo?: string
          numero?: string | null
          status?: string | null
          tipo_orcamento?: number | null
          valor?: number | null
          vendedor?: string | null
        }
        Relationships: []
      }
      lizy_com_sync: {
        Row: {
          empresa: string
          qtd_notas: number | null
          qtd_orcamentos: number | null
          ultimo_erro: string | null
          ultimo_erro_em: string | null
          ultimo_sucesso: string | null
        }
        ComputedFields: never
        Insert: {
          empresa: string
          qtd_notas?: number | null
          qtd_orcamentos?: number | null
          ultimo_erro?: string | null
          ultimo_erro_em?: string | null
          ultimo_sucesso?: string | null
        }
        Update: {
          empresa?: string
          qtd_notas?: number | null
          qtd_orcamentos?: number | null
          ultimo_erro?: string | null
          ultimo_erro_em?: string | null
          ultimo_sucesso?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      lizy_com_replace_snapshot: {
        Args: {
          p_clientes: Json
          p_coletado_em: string
          p_empresa: string
          p_notas: Json
          p_orcamentos: Json
          p_periodo_fim: string
          p_periodo_inicio: string
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
