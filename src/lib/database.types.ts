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
      leads: {
        Row: {
          address: string | null
          business_name: string
          category: string | null
          channel: string | null
          city: string | null
          country: string | null
          created_at: string | null
          email: string | null
          facebook_url: string | null
          has_website: boolean | null
          id: string
          instagram_url: string | null
          lead_bucket: string | null
          notes: string | null
          phone: string | null
          rating: number | null
          reviews_count: number | null
          scrape_id: string | null
          status: string | null
          updated_at: string | null
          website: string | null
        }
        Insert: {
          address?: string | null
          business_name: string
          category?: string | null
          channel?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          email?: string | null
          facebook_url?: string | null
          has_website?: boolean | null
          id?: string
          instagram_url?: string | null
          lead_bucket?: string | null
          notes?: string | null
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          scrape_id?: string | null
          status?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          business_name?: string
          category?: string | null
          channel?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          email?: string | null
          facebook_url?: string | null
          has_website?: boolean | null
          id?: string
          instagram_url?: string | null
          lead_bucket?: string | null
          notes?: string | null
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          scrape_id?: string | null
          status?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_scrape_id_fkey"
            columns: ["scrape_id"]
            isOneToOne: false
            referencedRelation: "scrapes"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach: {
        Row: {
          channel: string | null
          id: string
          lead_id: string | null
          outcome: string | null
          sent_at: string | null
          template: string | null
        }
        Insert: {
          channel?: string | null
          id?: string
          lead_id?: string | null
          outcome?: string | null
          sent_at?: string | null
          template?: string | null
        }
        Update: {
          channel?: string | null
          id?: string
          lead_id?: string | null
          outcome?: string | null
          sent_at?: string | null
          template?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outreach_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      scrapes: {
        Row: {
          apify_run_id: string | null
          business_type: string | null
          city: string | null
          country: string | null
          created_at: string | null
          id: string
          include_outdated: boolean | null
          max_results: number | null
          no_website_count: number | null
          only_no_website: boolean | null
          source: string
          status: string | null
          total_found: number | null
        }
        Insert: {
          apify_run_id?: string | null
          business_type?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          id?: string
          include_outdated?: boolean | null
          max_results?: number | null
          no_website_count?: number | null
          only_no_website?: boolean | null
          source?: string
          status?: string | null
          total_found?: number | null
        }
        Update: {
          apify_run_id?: string | null
          business_type?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          id?: string
          include_outdated?: boolean | null
          max_results?: number | null
          no_website_count?: number | null
          only_no_website?: boolean | null
          source?: string
          status?: string | null
          total_found?: number | null
        }
        Relationships: []
      }
      templates: {
        Row: {
          body: string | null
          channel: string | null
          created_at: string | null
          id: string
          name: string | null
        }
        Insert: {
          body?: string | null
          channel?: string | null
          created_at?: string | null
          id?: string
          name?: string | null
        }
        Update: {
          body?: string | null
          channel?: string | null
          created_at?: string | null
          id?: string
          name?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
