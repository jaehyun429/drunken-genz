// 자동 생성 — 손으로 고치지 않는다. 다시 뽑기: npm run gen:types:supabase (supabase CLI 3.8.0, public 스키마)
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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      analysis_pattern: {
        Row: {
          created_at: string
          edited_text: string | null
          evidence: NonNullable<Json>
          excluded: boolean
          feedback: string | null
          feedback_at: string | null
          feedback_evidence_count: number | null
          hidden: boolean
          id: string
          reask: string | null
          reask_new_count: number | null
          resurfaced: boolean
          text: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edited_text?: string | null
          evidence: NonNullable<Json>
          excluded?: boolean
          feedback?: string | null
          feedback_at?: string | null
          feedback_evidence_count?: number | null
          hidden?: boolean
          id?: string
          reask?: string | null
          reask_new_count?: number | null
          resurfaced?: boolean
          text: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          edited_text?: string | null
          evidence?: NonNullable<Json>
          excluded?: boolean
          feedback?: string | null
          feedback_at?: string | null
          feedback_evidence_count?: number | null
          hidden?: boolean
          id?: string
          reask?: string | null
          reask_new_count?: number | null
          resurfaced?: boolean
          text?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      analysis_run: {
        Row: {
          criteria: Json | null
          input_hash: string | null
          last_updated: string
          model: string | null
          record_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criteria?: Json | null
          input_hash?: string | null
          last_updated?: string
          model?: string | null
          record_count: number
          user_id: string
        }
        Update: {
          criteria?: Json | null
          input_hash?: string | null
          last_updated?: string
          model?: string | null
          record_count?: number
          user_id?: string
        }
        Relationships: []
      }
      block: {
        Row: {
          blocked_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          blocked_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      experience: {
        Row: {
          accept_coffeechat: boolean
          accept_questions: boolean
          activity_name: string
          ai_tags: string[]
          conditions: NonNullable<Json>
          created_at: string
          custom_chips: string[]
          did_chips: string[]
          did_notes: NonNullable<Json>
          embedding: string | null
          emotion_chips: string[]
          genre: string
          id: string
          masked: Json | null
          official_activity_id: string | null
          official_org_id: string | null
          official_period: number | null
          one_liner: string | null
          period_end: string | null
          period_start: string
          photos: string[]
          pinned: boolean
          place: string | null
          published_at: string | null
          published_snapshot: Json | null
          role: string
          show_org: boolean
          situation_chips: string[]
          situation_notes: NonNullable<Json>
          status: string
          type: string | null
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          accept_coffeechat?: boolean
          accept_questions?: boolean
          activity_name: string
          ai_tags?: string[]
          conditions?: NonNullable<Json>
          created_at?: string
          custom_chips?: string[]
          did_chips?: string[]
          did_notes?: NonNullable<Json>
          embedding?: string | null
          emotion_chips?: string[]
          genre: string
          id?: string
          masked?: Json | null
          official_activity_id?: string | null
          official_org_id?: string | null
          official_period?: number | null
          one_liner?: string | null
          period_end?: string | null
          period_start: string
          photos?: string[]
          pinned?: boolean
          place?: string | null
          published_at?: string | null
          published_snapshot?: Json | null
          role: string
          show_org?: boolean
          situation_chips?: string[]
          situation_notes?: NonNullable<Json>
          status?: string
          type?: string | null
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Update: {
          accept_coffeechat?: boolean
          accept_questions?: boolean
          activity_name?: string
          ai_tags?: string[]
          conditions?: NonNullable<Json>
          created_at?: string
          custom_chips?: string[]
          did_chips?: string[]
          did_notes?: NonNullable<Json>
          embedding?: string | null
          emotion_chips?: string[]
          genre?: string
          id?: string
          masked?: Json | null
          official_activity_id?: string | null
          official_org_id?: string | null
          official_period?: number | null
          one_liner?: string | null
          period_end?: string | null
          period_start?: string
          photos?: string[]
          pinned?: boolean
          place?: string | null
          published_at?: string | null
          published_snapshot?: Json | null
          role?: string
          show_org?: boolean
          situation_chips?: string[]
          situation_notes?: NonNullable<Json>
          status?: string
          type?: string | null
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience_official_activity_id_fkey"
            columns: ["official_activity_id"]
            isOneToOne: false
            referencedRelation: "official_activity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experience_official_org_fk"
            columns: ["official_activity_id", "official_org_id"]
            isOneToOne: false
            referencedRelation: "official_activity_org"
            referencedColumns: ["activity_id", "id"]
          },
        ]
      }
      experience_log: {
        Row: {
          created_at: string
          emotion_chips: string[]
          experience_id: string
          extras: NonNullable<Json>
          id: string
          log_date: string
          one_liner: string | null
          situation_chips: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emotion_chips?: string[]
          experience_id: string
          extras?: NonNullable<Json>
          id: string
          log_date?: string
          one_liner?: string | null
          situation_chips?: string[]
          user_id?: string
        }
        Update: {
          created_at?: string
          emotion_chips?: string[]
          experience_id?: string
          extras?: NonNullable<Json>
          id?: string
          log_date?: string
          one_liner?: string | null
          situation_chips?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience_log_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experience"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experience_log_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experience_public"
            referencedColumns: ["experience_id"]
          },
        ]
      }
      helpful_reason: {
        Row: {
          chip: string
          created_at: string
          id: string
          qa_id: string
          text: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chip: string
          created_at?: string
          id?: string
          qa_id: string
          text?: string | null
          user_id: string
        }
        Update: {
          chip?: string
          created_at?: string
          id?: string
          qa_id?: string
          text?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "helpful_reason_qa_id_fkey"
            columns: ["qa_id"]
            isOneToOne: false
            referencedRelation: "qa"
            referencedColumns: ["id"]
          },
        ]
      }
      notification: {
        Row: {
          count: number
          created_at: string
          grouped_key: string | null
          id: string
          payload: NonNullable<Json>
          push_checked_at: string | null
          pushed_at: string | null
          read: boolean
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          created_at?: string
          grouped_key?: string | null
          id?: string
          payload?: NonNullable<Json>
          push_checked_at?: string | null
          pushed_at?: string | null
          read?: boolean
          type: string
          user_id: string
        }
        Update: {
          count?: number
          created_at?: string
          grouped_key?: string | null
          id?: string
          payload?: NonNullable<Json>
          push_checked_at?: string | null
          pushed_at?: string | null
          read?: boolean
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_setting: {
        Row: {
          push_enabled: boolean
          quiet_end: string
          quiet_start: string
          reminders: NonNullable<Json>
          types: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          push_enabled?: boolean
          quiet_end?: string
          quiet_start?: string
          reminders?: NonNullable<Json>
          types?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          push_enabled?: boolean
          quiet_end?: string
          quiet_start?: string
          reminders?: NonNullable<Json>
          types?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      official_activity: {
        Row: {
          aliases: string[]
          created_at: string
          created_by: string | null
          genre: string | null
          id: string
          name: string
          organizer: string | null
          status: string
          type: string | null
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          created_at?: string
          created_by?: string | null
          genre?: string | null
          id?: string
          name: string
          organizer?: string | null
          status?: string
          type?: string | null
        }
        Update: {
          aliases?: string[]
          created_at?: string
          created_by?: string | null
          genre?: string | null
          id?: string
          name?: string
          organizer?: string | null
          status?: string
          type?: string | null
        }
        Relationships: []
      }
      official_activity_org: {
        Row: {
          activity_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "official_activity_org_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "official_activity"
            referencedColumns: ["id"]
          },
        ]
      }
      profile: {
        Row: {
          bio: string | null
          created_at: string
          grade: string | null
          major_field: string | null
          nickname: string
          school: string | null
          school_verified: boolean
          show_bio: boolean
          show_grade: boolean
          show_major: boolean
          show_qa: boolean
          show_school: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          grade?: string | null
          major_field?: string | null
          nickname: string
          school?: string | null
          school_verified?: boolean
          show_bio?: boolean
          show_grade?: boolean
          show_major?: boolean
          show_qa?: boolean
          show_school?: boolean
          updated_at?: string
          user_id?: string
        }
        Update: {
          bio?: string | null
          created_at?: string
          grade?: string | null
          major_field?: string | null
          nickname?: string
          school?: string | null
          school_verified?: boolean
          show_bio?: boolean
          show_grade?: boolean
          show_major?: boolean
          show_qa?: boolean
          show_school?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_device: {
        Row: {
          device_id: string
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          device_id: string
          platform: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          device_id?: string
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      qa: {
        Row: {
          answer: string | null
          answer_edited_at: string | null
          answered_at: string | null
          asker_id: string
          created_at: string
          experience_id: string
          id: string
          question: string
          type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          answer_edited_at?: string | null
          answered_at?: string | null
          asker_id: string
          created_at?: string
          experience_id: string
          id?: string
          question: string
          type?: string | null
          updated_at?: string
        }
        Update: {
          answer?: string | null
          answer_edited_at?: string | null
          answered_at?: string | null
          asker_id?: string
          created_at?: string
          experience_id?: string
          id?: string
          question?: string
          type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "qa_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experience"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qa_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experience_public"
            referencedColumns: ["experience_id"]
          },
        ]
      }
      qa_curious: {
        Row: {
          created_at: string
          qa_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          qa_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          qa_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "qa_curious_qa_id_fkey"
            columns: ["qa_id"]
            isOneToOne: false
            referencedRelation: "qa"
            referencedColumns: ["id"]
          },
        ]
      }
      question: {
        Row: {
          answer: string | null
          answered_at: string | null
          axis: string | null
          created_at: string
          done_answer: string | null
          done_dismissed: boolean
          done_experience_id: string | null
          experience_id: string | null
          generation: number
          id: string
          is_done: boolean
          linked_experience_id: string | null
          memo: string | null
          notify_on_related: boolean
          related_new: boolean
          related_notified_at: string | null
          saved: boolean
          source: string
          source_activity_name: string
          text: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          answered_at?: string | null
          axis?: string | null
          created_at?: string
          done_answer?: string | null
          done_dismissed?: boolean
          done_experience_id?: string | null
          experience_id?: string | null
          generation?: number
          id?: string
          is_done?: boolean
          linked_experience_id?: string | null
          memo?: string | null
          notify_on_related?: boolean
          related_new?: boolean
          related_notified_at?: string | null
          saved?: boolean
          source: string
          source_activity_name: string
          text: string
          type: string
          user_id: string
        }
        Update: {
          answer?: string | null
          answered_at?: string | null
          axis?: string | null
          created_at?: string
          done_answer?: string | null
          done_dismissed?: boolean
          done_experience_id?: string | null
          experience_id?: string | null
          generation?: number
          id?: string
          is_done?: boolean
          linked_experience_id?: string | null
          memo?: string | null
          notify_on_related?: boolean
          related_new?: boolean
          related_notified_at?: string | null
          saved?: boolean
          source?: string
          source_activity_name?: string
          text?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_done_experience_id_fkey"
            columns: ["done_experience_id"]
            isOneToOne: false
            referencedRelation: "experience"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_done_experience_id_fkey"
            columns: ["done_experience_id"]
            isOneToOne: false
            referencedRelation: "experience_public"
            referencedColumns: ["experience_id"]
          },
          {
            foreignKeyName: "question_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experience"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experience_public"
            referencedColumns: ["experience_id"]
          },
          {
            foreignKeyName: "question_linked_experience_id_fkey"
            columns: ["linked_experience_id"]
            isOneToOne: false
            referencedRelation: "experience"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_linked_experience_id_fkey"
            columns: ["linked_experience_id"]
            isOneToOne: false
            referencedRelation: "experience_public"
            referencedColumns: ["experience_id"]
          },
        ]
      }
      question_batch: {
        Row: {
          attempts: number
          created_at: string
          error_detail: string | null
          experience_id: string
          failure_reason: string | null
          finished_at: string | null
          generation: number
          id: string
          input_hash: string
          model: string | null
          no_new: boolean
          prompt_version: string | null
          shown_texts: NonNullable<Json>
          status: string
          trigger: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          error_detail?: string | null
          experience_id: string
          failure_reason?: string | null
          finished_at?: string | null
          generation: number
          id?: string
          input_hash: string
          model?: string | null
          no_new?: boolean
          prompt_version?: string | null
          shown_texts?: NonNullable<Json>
          status?: string
          trigger: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          error_detail?: string | null
          experience_id?: string
          failure_reason?: string | null
          finished_at?: string | null
          generation?: number
          id?: string
          input_hash?: string
          model?: string | null
          no_new?: boolean
          prompt_version?: string | null
          shown_texts?: NonNullable<Json>
          status?: string
          trigger?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_batch_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experience"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_batch_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experience_public"
            referencedColumns: ["experience_id"]
          },
        ]
      }
      reaction: {
        Row: {
          chip: string
          created_at: string
          experience_id: string
          note: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chip: string
          created_at?: string
          experience_id: string
          note?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          chip?: string
          created_at?: string
          experience_id?: string
          note?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reaction_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experience"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reaction_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experience_public"
            referencedColumns: ["experience_id"]
          },
        ]
      }
      related_cache: {
        Row: {
          computed_at: string
          filter: string
          items: NonNullable<Json>
          model: string | null
          question_id: string
        }
        ComputedFields: never
        Insert: {
          computed_at?: string
          filter?: string
          items: NonNullable<Json>
          model?: string | null
          question_id: string
        }
        Update: {
          computed_at?: string
          filter?: string
          items?: NonNullable<Json>
          model?: string | null
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "related_cache_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "question"
            referencedColumns: ["id"]
          },
        ]
      }
      report: {
        Row: {
          content: string
          created_at: string
          id: string
          note: string | null
          qa_id: string
          reason: string
          reporter_id: string
          resolved_at: string | null
          resolved_by: string | null
          resolved_reason: string | null
          status: string
          target: string
          writer_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          note?: string | null
          qa_id: string
          reason: string
          reporter_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_reason?: string | null
          status?: string
          target: string
          writer_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          note?: string | null
          qa_id?: string
          reason?: string
          reporter_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_reason?: string | null
          status?: string
          target?: string
          writer_id?: string
        }
        Relationships: []
      }
      saved_activity: {
        Row: {
          activity_id: string
          created_at: string
          notified_at: string | null
          notify: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          created_at?: string
          notified_at?: string | null
          notify?: boolean
          user_id: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          notified_at?: string | null
          notify?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_activity_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "official_activity"
            referencedColumns: ["id"]
          },
        ]
      }
      write_restriction: {
        Row: {
          lifted_at: string | null
          lifted_by: string | null
          restricted_until: string | null
          strikes: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          lifted_at?: string | null
          lifted_by?: string | null
          restricted_until?: string | null
          strikes?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          lifted_at?: string | null
          lifted_by?: string | null
          restricted_until?: string | null
          strikes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      admin_report_queue: {
        Row: {
          activity_name: string | null
          content: string | null
          created_at: string | null
          note: string | null
          qa_exists: boolean | null
          qa_id: string | null
          reason: string | null
          report_id: string | null
          same_reports: number | null
          target: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      experience_public: {
        Row: {
          accept_questions: boolean | null
          blur_counts: Json | null
          experience_id: string | null
          masked: Json | null
          published_at: string | null
          published_snapshot: Json | null
          user_id: string | null
          visibility: string | null
        }
        ComputedFields: never
        Insert: {
          accept_questions?: boolean | null
          blur_counts?: never
          experience_id?: string | null
          masked?: Json | null
          published_at?: string | null
          published_snapshot?: Json | null
          user_id?: string | null
          visibility?: string | null
        }
        Update: {
          accept_questions?: boolean | null
          blur_counts?: never
          experience_id?: string | null
          masked?: Json | null
          published_at?: string | null
          published_snapshot?: Json | null
          user_id?: string | null
          visibility?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      activity_search_text: {
        Args: { aliases: string[]; name: string }
        Returns: string
      }
      admin_delete_report: {
        Args: { p_by: string; p_reason: string; p_report: string }
        Returns: string
      }
      admin_lift_restriction: {
        Args: { p_by: string; p_user: string }
        Returns: string
      }
      admin_restore_report: {
        Args: { p_by: string; p_report: string }
        Returns: string
      }
      contact_like: { Args: { s: string }; Returns: boolean }
      hangul_initials: { Args: { s: string }; Returns: string }
      jsonb_notes_ok: { Args: { max: number; notes: Json }; Returns: boolean }
      match_public_cards: {
        Args: {
          k?: number
          me: string
          min_sim?: number
          query_embedding: string
        }
        Returns: {
          experience_id: string
          similarity: number
        }[]
      }
      notification_add: {
        Args: {
          p_bump?: boolean
          p_grouped_key?: string
          p_payload: Json
          p_type: string
          p_user: string
        }
        Returns: string
      }
      public_blur_counts: { Args: { snap: Json }; Returns: Json }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      soyun_post_webhook: {
        Args: { body: Json; path: string }
        Returns: undefined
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
