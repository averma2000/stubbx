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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      buyer_details: {
        Row: {
          organization_name: string | null
          procurement_capacity_tonnes: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          organization_name?: string | null
          procurement_capacity_tonnes?: number | null
          user_id: string
        }
        Update: {
          organization_name?: string | null
          procurement_capacity_tonnes?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "buyer_details_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      farmer_details: {
        Row: {
          farm_name: string | null
          land_area_acres: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          farm_name?: string | null
          land_area_acres?: number | null
          user_id: string
        }
        Update: {
          farm_name?: string | null
          land_area_acres?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "farmer_details_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_bookings: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          machine_listing_id: string
          quoted_total: number | null
          renter_id: string
          starts_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          machine_listing_id: string
          quoted_total?: number | null
          renter_id: string
          starts_at: string
          status?: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          machine_listing_id?: string
          quoted_total?: number | null
          renter_id?: string
          starts_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "machine_bookings_machine_listing_id_fkey"
            columns: ["machine_listing_id"]
            isOneToOne: false
            referencedRelation: "machine_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_bookings_renter_id_fkey"
            columns: ["renter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_details: {
        Row: {
          business_name: string | null
          operator_provided: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_name?: string | null
          operator_provided?: boolean
          user_id: string
        }
        Update: {
          business_name?: string | null
          operator_provided?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "machine_details_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_listings: {
        Row: {
          available: boolean
          created_at: string
          daily_rate: number | null
          description: string | null
          district: string
          hourly_rate: number | null
          id: string
          machine_type: string
          name: string
          owner_id: string
          state: string
          status: Database["public"]["Enums"]["listing_status"]
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          created_at?: string
          daily_rate?: number | null
          description?: string | null
          district: string
          hourly_rate?: number | null
          id?: string
          machine_type: string
          name: string
          owner_id: string
          state: string
          status?: Database["public"]["Enums"]["listing_status"]
        }
        Update: {
          available?: boolean
          created_at?: string
          daily_rate?: number | null
          description?: string | null
          district?: string
          hourly_rate?: number | null
          id?: string
          machine_type?: string
          name?: string
          owner_id?: string
          state?: string
          status?: Database["public"]["Enums"]["listing_status"]
        }
        Relationships: [
          {
            foreignKeyName: "machine_listings_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          district: string | null
          full_name: string | null
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          state: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          district?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          role: Database["public"]["Enums"]["user_role"]
          state?: string | null
        }
        Update: {
          created_at?: string
          district?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          state?: string | null
        }
        Relationships: []
      }
      straw_listings: {
        Row: {
          created_at: string
          crop_type: string
          description: string | null
          district: string
          farmer_id: string
          id: string
          latitude: number | null
          longitude: number | null
          pickup_address: string | null
          price_per_tonne: number
          quantity_tonnes: number
          state: string
          status: Database["public"]["Enums"]["listing_status"]
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crop_type: string
          description?: string | null
          district: string
          farmer_id: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          pickup_address?: string | null
          price_per_tonne: number
          quantity_tonnes: number
          state: string
          status?: Database["public"]["Enums"]["listing_status"]
          title: string
        }
        Update: {
          created_at?: string
          crop_type?: string
          description?: string | null
          district?: string
          farmer_id?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          pickup_address?: string | null
          price_per_tonne?: number
          quantity_tonnes?: number
          state?: string
          status?: Database["public"]["Enums"]["listing_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "straw_listings_farmer_id_fkey"
            columns: ["farmer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      straw_orders: {
        Row: {
          agreed_price_per_tonne: number
          buyer_id: string
          created_at: string
          id: string
          listing_id: string
          quantity_tonnes: number
          status: string
        }
        ComputedFields: never
        Insert: {
          agreed_price_per_tonne: number
          buyer_id: string
          created_at?: string
          id?: string
          listing_id: string
          quantity_tonnes: number
          status?: string
        }
        Update: {
          agreed_price_per_tonne?: number
          buyer_id?: string
          created_at?: string
          id?: string
          listing_id?: string
          quantity_tonnes?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "straw_orders_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "straw_orders_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "straw_listings"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      listing_status: "draft" | "active" | "reserved" | "sold" | "inactive"
      user_role: "farmer" | "machine_owner" | "biogas_buyer"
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
    Enums: {
      listing_status: ["draft", "active", "reserved", "sold", "inactive"],
      user_role: ["farmer", "machine_owner", "biogas_buyer"],
    },
  },
} as const
