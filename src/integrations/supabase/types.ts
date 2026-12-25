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
      characters: {
        Row: {
          accent: string | null
          avatar_url: string | null
          created_at: string
          greeting: string | null
          id: string
          is_public: boolean
          name: string
          persona: string
          scenario: string | null
          tagline: string | null
          tags: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accent?: string | null
          avatar_url?: string | null
          created_at?: string
          greeting?: string | null
          id?: string
          is_public?: boolean
          name: string
          persona?: string
          scenario?: string | null
          tagline?: string | null
          tags?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          accent?: string | null
          avatar_url?: string | null
          created_at?: string
          greeting?: string | null
          id?: string
          is_public?: boolean
          name?: string
          persona?: string
          scenario?: string | null
          tagline?: string | null
          tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_images: {
        Row: {
          caption: string | null
          chat_id: string
          created_at: string
          id: string
          image_url: string
          message_id: string | null
          style: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          chat_id: string
          created_at?: string
          id?: string
          image_url: string
          message_id?: string | null
          style: string
          user_id?: string
        }
        Update: {
          caption?: string | null
          chat_id?: string
          created_at?: string
          id?: string
          image_url?: string
          message_id?: string | null
          style?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_images_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_images_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_images_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_memories: {
        Row: {
          category: string
          chat_id: string
          content: string
          created_at: string
          detail: string | null
          id: string
          importance: string
          source: string
          status: string
          subject: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          chat_id: string
          content: string
          created_at?: string
          detail?: string | null
          id?: string
          importance?: string
          source?: string
          status?: string
          subject?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          category?: string
          chat_id?: string
          content?: string
          created_at?: string
          detail?: string | null
          id?: string
          importance?: string
          source?: string
          status?: string
          subject?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_memories_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_memories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          alternatives: NonNullable<Json>
          chat_id: string
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alternatives?: NonNullable<Json>
          chat_id: string
          content?: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          alternatives?: NonNullable<Json>
          chat_id?: string
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
        ]
      }
      chats: {
        Row: {
          character_id: string | null
          character_snapshot: Json | null
          created_at: string
          deleted_at: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          character_id?: string | null
          character_snapshot?: Json | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          character_id?: string | null
          character_snapshot?: Json | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chats_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          creativity: number
          default_model: string
          display_name: string | null
          gemini_api_keys: string | null
          gemini_model: string | null
          id: string
          local_api_key: string | null
          local_base_url: string | null
          local_enabled: boolean
          local_model: string | null
          openrouter_api_key: string | null
          openrouter_model: string | null
          style_instructions: string | null
          updated_at: string
          user_persona: string | null
          voice_enabled: boolean
          voice_examples: NonNullable<Json>
          voice_source_chat: string | null
          voice_source_label: string | null
          voice_style: string | null
          voice_trained_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          creativity?: number
          default_model?: string
          display_name?: string | null
          gemini_api_keys?: string | null
          gemini_model?: string | null
          id: string
          local_api_key?: string | null
          local_base_url?: string | null
          local_enabled?: boolean
          local_model?: string | null
          openrouter_api_key?: string | null
          openrouter_model?: string | null
          style_instructions?: string | null
          updated_at?: string
          user_persona?: string | null
          voice_enabled?: boolean
          voice_examples?: NonNullable<Json>
          voice_source_chat?: string | null
          voice_source_label?: string | null
          voice_style?: string | null
          voice_trained_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          creativity?: number
          default_model?: string
          display_name?: string | null
          gemini_api_keys?: string | null
          gemini_model?: string | null
          id?: string
          local_api_key?: string | null
          local_base_url?: string | null
          local_enabled?: boolean
          local_model?: string | null
          openrouter_api_key?: string | null
          openrouter_model?: string | null
          style_instructions?: string | null
          updated_at?: string
          user_persona?: string | null
          voice_enabled?: boolean
          voice_examples?: NonNullable<Json>
          voice_source_chat?: string | null
          voice_source_label?: string | null
          voice_style?: string | null
          voice_trained_at?: string | null
        }
        Relationships: []
      }
      stories: {
        Row: {
          created_at: string
          deleted_at: string | null
          genre: string | null
          id: string
          plot_notes: string | null
          premise: string | null
          style_instructions: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          genre?: string | null
          id?: string
          plot_notes?: string | null
          premise?: string | null
          style_instructions?: string | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          genre?: string | null
          id?: string
          plot_notes?: string | null
          premise?: string | null
          style_instructions?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      story_chapters: {
        Row: {
          content: string
          created_at: string
          id: string
          position: number
          story_id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          position?: number
          story_id: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          position?: number
          story_id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_chapters_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_favorites: {
        Row: {
          created_at: string
          favorites: Json
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          favorites?: Json
          id?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          favorites?: Json
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          id: string
          is_unlimited: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          is_unlimited?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          is_unlimited?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          balance_after: number | null
          created_at: string
          id: string
          metadata: Json | null
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after?: number | null
          created_at?: string
          id?: string
          metadata?: Json | null
          reason: string
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number | null
          created_at?: string
          id?: string
          metadata?: Json | null
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_flame: {
        Row: {
          current_streak: number
          last_checkin_date: string | null
          longest_streak: number
          total_checkins: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          current_streak?: number
          last_checkin_date?: string | null
          longest_streak?: number
          total_checkins?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          current_streak?: number
          last_checkin_date?: string | null
          longest_streak?: number
          total_checkins?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_flame_shields: {
        Row: {
          consumed_on: string | null
          created_at: string
          earned_on: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consumed_on?: string | null
          created_at?: string
          earned_on: string
          id?: string
          user_id: string
        }
        Update: {
          consumed_on?: string | null
          created_at?: string
          earned_on?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      relics: {
        Row: {
          description: string
          icon: string
          id: string
          name: string
          origin: string
          position: number
          price: number
          rarity: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          icon?: string
          id?: string
          name: string
          origin?: string
          position?: number
          price?: number
          rarity?: string
          slug: string
        }
        Update: {
          description?: string
          icon?: string
          id?: string
          name?: string
          origin?: string
          position?: number
          price?: number
          rarity?: string
          slug?: string
        }
        Relationships: []
      }
      user_relics: {
        Row: {
          acquired_via: string
          created_at: string
          id: string
          relic_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acquired_via?: string
          created_at?: string
          id?: string
          relic_id: string
          user_id: string
        }
        Update: {
          acquired_via?: string
          created_at?: string
          id?: string
          relic_id?: string
          user_id?: string
        }
        Relationships: []
      }
      letters: {
        Row: {
          body: string
          category: string
          icon: string
          id: string
          position: number
          slug: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          category?: string
          icon?: string
          id?: string
          position?: number
          slug: string
          title: string
        }
        Update: {
          body?: string
          category?: string
          icon?: string
          id?: string
          position?: number
          slug?: string
          title?: string
        }
        Relationships: []
      }
      user_letters: {
        Row: {
          acquired_via: string
          created_at: string
          id: string
          letter_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acquired_via?: string
          created_at?: string
          id?: string
          letter_id: string
          user_id: string
        }
        Update: {
          acquired_via?: string
          created_at?: string
          id?: string
          letter_id?: string
          user_id?: string
        }
        Relationships: []
      }
      expedition_progress: {
        Row: {
          completed_at: string | null
          expedition_slug: string
          id: string
          progress: number
          rewarded_at: string | null
          target: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          expedition_slug: string
          id?: string
          progress?: number
          rewarded_at?: string | null
          target?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          expedition_slug?: string
          id?: string
          progress?: number
          rewarded_at?: string | null
          target?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      achievements: {
        Row: {
          constellation: string
          description: string
          icon: string
          id: string
          name: string
          position: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          constellation?: string
          description?: string
          icon?: string
          id?: string
          name: string
          position?: number
          slug: string
        }
        Update: {
          constellation?: string
          description?: string
          icon?: string
          id?: string
          name?: string
          position?: number
          slug?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      activity_log: {
        Row: {
          created_at: string
          detail: Json | null
          event_type: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: Json | null
          event_type: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          detail?: Json | null
          event_type?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_mascot: {
        Row: {
          accessories: Json
          color: string
          name: string
          species: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accessories?: Json
          color?: string
          name?: string
          species?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          accessories?: Json
          color?: string
          name?: string
          species?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      inspiration_favorites: {
        Row: {
          created_at: string
          id: string
          item_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_wallet: {
        Args: Record<string, never>
        Returns: {
          balance: number
          is_unlimited: boolean
        }[]
      }
      spend_centealas: {
        Args: { p_amount: number; p_reason: string; p_metadata?: Json }
        Returns: Json
      }
      award_centealas: {
        Args: { p_amount: number; p_reason: string; p_metadata?: Json }
        Returns: Json
      }
      claim_daily_checkin: {
        Args: Record<string, never>
        Returns: Json
      }
      purchase_relic: {
        Args: { p_slug: string }
        Returns: Json
      }
      claim_letter: {
        Args: { p_slug: string }
        Returns: Json
      }
      get_expeditions: {
        Args: Record<string, never>
        Returns: Json
      }
      claim_expedition: {
        Args: { p_slug: string; p_target: number; p_reward: number }
        Returns: Json
      }
      evaluate_achievements: {
        Args: Record<string, never>
        Returns: number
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
