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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      geo_risk_reference: {
        Row: {
          composite_geo_score: number
          country_code: string
          country_name: string
          infrastructure_score: number
          last_updated: string | null
          natural_disaster_risk: number
          political_stability: number
          source: string | null
        }
        Insert: {
          composite_geo_score: number
          country_code: string
          country_name: string
          infrastructure_score: number
          last_updated?: string | null
          natural_disaster_risk: number
          political_stability: number
          source?: string | null
        }
        Update: {
          composite_geo_score?: number
          country_code?: string
          country_name?: string
          infrastructure_score?: number
          last_updated?: string | null
          natural_disaster_risk?: number
          political_stability?: number
          source?: string | null
        }
        Relationships: []
      }
      impact_simulations: {
        Row: {
          affected_categories: string[]
          created_at: string
          created_by: string
          delay_days: number
          id: string
          mitigation_cost_eur: number | null
          name: string
          organization_id: string
          recovery_time_days: number | null
          revenue_at_risk_eur: number | null
          scenarios: Json
          stockout_probability: number | null
          supplier_id: string | null
        }
        Insert: {
          affected_categories?: string[]
          created_at?: string
          created_by: string
          delay_days: number
          id?: string
          mitigation_cost_eur?: number | null
          name: string
          organization_id: string
          recovery_time_days?: number | null
          revenue_at_risk_eur?: number | null
          scenarios?: Json
          stockout_probability?: number | null
          supplier_id?: string | null
        }
        Update: {
          affected_categories?: string[]
          created_at?: string
          created_by?: string
          delay_days?: number
          id?: string
          mitigation_cost_eur?: number | null
          name?: string
          organization_id?: string
          recovery_time_days?: number | null
          revenue_at_risk_eur?: number | null
          scenarios?: Json
          stockout_probability?: number | null
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "impact_simulations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "impact_simulations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "impact_simulations_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          plan: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          plan?: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          plan?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          organization_id: string
          role: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          organization_id: string
          role?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          organization_id?: string
          role?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      risk_scores: {
        Row: {
          computed_at: string
          concentration_score: number
          dependency_score: number
          financial_risk_score: number
          geo_risk_score: number
          id: string
          input_snapshot: Json
          organization_id: string
          overall_score: number
          supplier_id: string
          weights: Json
        }
        Insert: {
          computed_at?: string
          concentration_score: number
          dependency_score: number
          financial_risk_score: number
          geo_risk_score: number
          id?: string
          input_snapshot?: Json
          organization_id: string
          overall_score: number
          supplier_id: string
          weights?: Json
        }
        Update: {
          computed_at?: string
          concentration_score?: number
          dependency_score?: number
          financial_risk_score?: number
          geo_risk_score?: number
          id?: string
          input_snapshot?: Json
          organization_id?: string
          overall_score?: number
          supplier_id?: string
          weights?: Json
        }
        Relationships: [
          {
            foreignKeyName: "risk_scores_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "risk_scores_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_contracts: {
        Row: {
          annual_spend_eur: number | null
          contract_end: string | null
          contract_start: string | null
          created_at: string
          currency: string
          id: string
          incoterm: string | null
          lead_time_days: number | null
          organization_id: string
          payment_terms_days: number | null
          supplier_id: string
          updated_at: string
        }
        Insert: {
          annual_spend_eur?: number | null
          contract_end?: string | null
          contract_start?: string | null
          created_at?: string
          currency?: string
          id?: string
          incoterm?: string | null
          lead_time_days?: number | null
          organization_id: string
          payment_terms_days?: number | null
          supplier_id: string
          updated_at?: string
        }
        Update: {
          annual_spend_eur?: number | null
          contract_end?: string | null
          contract_start?: string | null
          created_at?: string
          currency?: string
          id?: string
          incoterm?: string | null
          lead_time_days?: number | null
          organization_id?: string
          payment_terms_days?: number | null
          supplier_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_contracts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_contracts_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          category: string
          city: string | null
          contact_email: string | null
          contact_phone: string | null
          country_code: string
          created_at: string
          criticality: string
          id: string
          legal_name: string | null
          name: string
          notes: string | null
          organization_id: string
          region: string | null
          status: string
          updated_at: string
          website: string | null
        }
        Insert: {
          category: string
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country_code: string
          created_at?: string
          criticality?: string
          id?: string
          legal_name?: string | null
          name: string
          notes?: string | null
          organization_id: string
          region?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          category?: string
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country_code?: string
          created_at?: string
          criticality?: string
          id?: string
          legal_name?: string | null
          name?: string
          notes?: string | null
          organization_id?: string
          region?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_organization_id: { Args: never; Returns: string }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
