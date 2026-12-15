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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ai_credit_uses: {
        Row: {
          feature: string
          id: string
          used_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          feature: string
          id?: string
          used_at?: string
          user_id: string
        }
        Update: {
          feature?: string
          id?: string
          used_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bg_games: {
        Row: {
          created_at: string
          deck_size: number
          drawn: number[]
          ended_at: string | null
          id: string
          join_code: string
          max_players: number
          name: string
          owner_id: string
          screen_code: string
          status: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deck_size?: number
          drawn?: number[]
          ended_at?: string | null
          id?: string
          join_code: string
          max_players?: number
          name: string
          owner_id: string
          screen_code?: string
          status?: string
          version?: number
        }
        Update: {
          created_at?: string
          deck_size?: number
          drawn?: number[]
          ended_at?: string | null
          id?: string
          join_code?: string
          max_players?: number
          name?: string
          owner_id?: string
          screen_code?: string
          status?: string
          version?: number
        }
        Relationships: []
      }
      bg_players: {
        Row: {
          bingo_at: string | null
          bingo_rank: number | null
          card: number[]
          false_claims: number
          game_id: string
          id: string
          joined_at: string
          marks: number[]
          name: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          bingo_at?: string | null
          bingo_rank?: number | null
          card: number[]
          false_claims?: number
          game_id: string
          id?: string
          joined_at?: string
          marks?: number[]
          name: string
          token_hash: string
        }
        Update: {
          bingo_at?: string | null
          bingo_rank?: number | null
          card?: number[]
          false_claims?: number
          game_id?: string
          id?: string
          joined_at?: string
          marks?: number[]
          name?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "bg_players_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "bg_games"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_entitlements: {
        Row: {
          environment: string | null
          expires_at: string | null
          management_url: string | null
          premium: boolean
          user_id: string
          valid_until: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          environment?: string | null
          expires_at?: string | null
          management_url?: string | null
          premium?: boolean
          user_id: string
          valid_until?: string
          verified_at?: string
        }
        Update: {
          environment?: string | null
          expires_at?: string | null
          management_url?: string | null
          premium?: boolean
          user_id?: string
          valid_until?: string
          verified_at?: string
        }
        Relationships: []
      }
      billing_webhook_events: {
        Row: {
          app_user_id: string | null
          environment: string | null
          event_id: string
          event_type: string
          outcome: string | null
          processed_at: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          app_user_id?: string | null
          environment?: string | null
          event_id: string
          event_type: string
          outcome?: string | null
          processed_at?: string | null
          received_at?: string
        }
        Update: {
          app_user_id?: string | null
          environment?: string | null
          event_id?: string
          event_type?: string
          outcome?: string | null
          processed_at?: string | null
          received_at?: string
        }
        Relationships: []
      }
      celebration_agenda: {
        Row: {
          celebration_id: string
          description: string | null
          id: string
          sort: number
          starts_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          celebration_id: string
          description?: string | null
          id?: string
          sort?: number
          starts_at?: string | null
          title: string
        }
        Update: {
          celebration_id?: string
          description?: string | null
          id?: string
          sort?: number
          starts_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "celebration_agenda_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: false
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
        ]
      }
      celebration_group_links: {
        Row: {
          active: boolean
          celebration_id: string
          created_at: string
          max_guests: number | null
          max_plus_ones: number
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          celebration_id: string
          created_at?: string
          max_guests?: number | null
          max_plus_ones?: number
          token: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          celebration_id?: string
          created_at?: string
          max_guests?: number | null
          max_plus_ones?: number
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "celebration_group_links_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: true
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
        ]
      }
      celebration_guests: {
        Row: {
          celebration_id: string
          created_at: string
          email: string | null
          id: string
          name: string
          phone: string | null
          plus_ones_allowed: number
          source: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          celebration_id: string
          created_at?: string
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          plus_ones_allowed?: number
          source?: string
          user_id?: string | null
        }
        Update: {
          celebration_id?: string
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          plus_ones_allowed?: number
          source?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "celebration_guests_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: false
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
        ]
      }
      celebration_invitations: {
        Row: {
          celebration_id: string
          draft: NonNullable<Json>
          published: Json | null
          published_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          celebration_id: string
          draft?: NonNullable<Json>
          published?: Json | null
          published_at?: string | null
          updated_at?: string
        }
        Update: {
          celebration_id?: string
          draft?: NonNullable<Json>
          published?: Json | null
          published_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "celebration_invitations_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: true
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
        ]
      }
      celebration_members: {
        Row: {
          celebration_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          celebration_id: string
          role: string
          user_id: string
        }
        Update: {
          celebration_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "celebration_members_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: false
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
        ]
      }
      celebration_memories: {
        Row: {
          author_id: string
          caption: string | null
          celebration_id: string
          created_at: string
          id: string
          photo_path: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          caption?: string | null
          celebration_id: string
          created_at?: string
          id?: string
          photo_path: string
        }
        Update: {
          author_id?: string
          caption?: string | null
          celebration_id?: string
          created_at?: string
          id?: string
          photo_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "celebration_memories_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: false
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
        ]
      }
      celebration_tasks: {
        Row: {
          assignee_guest_id: string | null
          celebration_id: string
          created_at: string
          done: boolean
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          assignee_guest_id?: string | null
          celebration_id: string
          created_at?: string
          done?: boolean
          id?: string
          title: string
        }
        Update: {
          assignee_guest_id?: string | null
          celebration_id?: string
          created_at?: string
          done?: boolean
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "celebration_tasks_assignee_guest_id_fkey"
            columns: ["assignee_guest_id"]
            isOneToOne: false
            referencedRelation: "celebration_guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "celebration_tasks_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: false
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
        ]
      }
      celebrations: {
        Row: {
          budget_amount: number | null
          budget_currency: string
          celebration_type: string
          celebration_type_label: string | null
          cover_path: string | null
          created_at: string
          description: string | null
          dress_code: string | null
          expected_guests: number | null
          id: string
          location_kind: string
          location_text: string | null
          location_url: string | null
          owner_id: string
          privacy: string
          slug: string
          starts_at: string
          theme_slug: string
          timezone: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget_amount?: number | null
          budget_currency?: string
          celebration_type?: string
          celebration_type_label?: string | null
          cover_path?: string | null
          created_at?: string
          description?: string | null
          dress_code?: string | null
          expected_guests?: number | null
          id?: string
          location_kind?: string
          location_text?: string | null
          location_url?: string | null
          owner_id: string
          privacy?: string
          slug?: string
          starts_at: string
          theme_slug?: string
          timezone?: string
          title: string
          updated_at?: string
        }
        Update: {
          budget_amount?: number | null
          budget_currency?: string
          celebration_type?: string
          celebration_type_label?: string | null
          cover_path?: string | null
          created_at?: string
          description?: string | null
          dress_code?: string | null
          expected_guests?: number | null
          id?: string
          location_kind?: string
          location_text?: string | null
          location_url?: string | null
          owner_id?: string
          privacy?: string
          slug?: string
          starts_at?: string
          theme_slug?: string
          timezone?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      guest_invite_tokens: {
        Row: {
          created_at: string
          expires_at: string
          guest_id: string
          id: string
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          guest_id: string
          id?: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          guest_id?: string
          id?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "guest_invite_tokens_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "celebration_guests"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_responses: {
        Row: {
          bringing: string | null
          dietary_notes: string | null
          guest_id: string
          message: string | null
          plus_ones: number
          responded_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          bringing?: string | null
          dietary_notes?: string | null
          guest_id: string
          message?: string | null
          plus_ones?: number
          responded_at?: string | null
          status?: string
        }
        Update: {
          bringing?: string | null
          dietary_notes?: string | null
          guest_id?: string
          message?: string | null
          plus_ones?: number
          responded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitation_responses_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: true
            referencedRelation: "celebration_guests"
            referencedColumns: ["id"]
          },
        ]
      }
      jg_advent_calendars: {
        Row: {
          celebration_id: string
          created_at: string
          creator_id: string
          id: string
          timezone: string
          title: string
          year: number
        }
        ComputedFields: never
        Insert: {
          celebration_id: string
          created_at?: string
          creator_id: string
          id?: string
          timezone: string
          title: string
          year: number
        }
        Update: {
          celebration_id?: string
          created_at?: string
          creator_id?: string
          id?: string
          timezone?: string
          title?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "jg_advent_calendars_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: true
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
        ]
      }
      jg_advent_doors: {
        Row: {
          calendar_id: string
          day: number
          message: string
          title: string
        }
        ComputedFields: never
        Insert: {
          calendar_id: string
          day: number
          message?: string
          title?: string
        }
        Update: {
          calendar_id?: string
          day?: number
          message?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "jg_advent_doors_calendar_id_fkey"
            columns: ["calendar_id"]
            isOneToOne: false
            referencedRelation: "jg_advent_calendars"
            referencedColumns: ["id"]
          },
        ]
      }
      jg_advent_openings: {
        Row: {
          calendar_id: string
          day: number
          opened_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calendar_id: string
          day: number
          opened_at?: string
          user_id: string
        }
        Update: {
          calendar_id?: string
          day?: number
          opened_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jg_advent_openings_calendar_id_day_fkey"
            columns: ["calendar_id", "day"]
            isOneToOne: false
            referencedRelation: "jg_advent_doors"
            referencedColumns: ["calendar_id", "day"]
          },
        ]
      }
      jg_capsule_entries: {
        Row: {
          author_id: string
          capsule_id: string
          created_at: string
          id: string
          message: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          capsule_id: string
          created_at?: string
          id?: string
          message: string
        }
        Update: {
          author_id?: string
          capsule_id?: string
          created_at?: string
          id?: string
          message?: string
        }
        Relationships: [
          {
            foreignKeyName: "jg_capsule_entries_capsule_id_fkey"
            columns: ["capsule_id"]
            isOneToOne: false
            referencedRelation: "jg_capsules"
            referencedColumns: ["id"]
          },
        ]
      }
      jg_capsules: {
        Row: {
          celebration_id: string
          created_at: string
          creator_id: string
          id: string
          opens_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          celebration_id: string
          created_at?: string
          creator_id: string
          id?: string
          opens_at: string
          title: string
        }
        Update: {
          celebration_id?: string
          created_at?: string
          creator_id?: string
          id?: string
          opens_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "jg_capsules_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: false
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
        ]
      }
      jg_wishes: {
        Row: {
          author_id: string
          celebration_id: string
          created_at: string
          id: string
          kind: string
          message: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          celebration_id: string
          created_at?: string
          id?: string
          kind: string
          message: string
        }
        Update: {
          author_id?: string
          celebration_id?: string
          created_at?: string
          id?: string
          kind?: string
          message?: string
        }
        Relationships: [
          {
            foreignKeyName: "jg_wishes_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: false
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
        ]
      }
      jolly_voice_sessions: {
        Row: {
          id: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          started_at?: string
          user_id: string
        }
        Update: {
          id?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      santa_vip_content: {
        Row: {
          data: Json
          key: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data: Json
          key: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          data?: Json
          key?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      santa_vip_gifts: {
        Row: {
          created_at: string
          gift_description: string | null
          gift_name: string
          gift_number: number
          id: string
          owner_id: string
          revealed_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gift_description?: string | null
          gift_name: string
          gift_number: number
          id?: string
          owner_id: string
          revealed_at?: string | null
        }
        Update: {
          created_at?: string
          gift_description?: string | null
          gift_name?: string
          gift_number?: number
          id?: string
          owner_id?: string
          revealed_at?: string | null
        }
        Relationships: []
      }
      santa_vip_show: {
        Row: {
          owner_id: string
          revision: number
          scene: Json
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          owner_id: string
          revision?: number
          scene?: Json
          updated_at?: string
        }
        Update: {
          owner_id?: string
          revision?: number
          scene?: Json
          updated_at?: string
        }
        Relationships: []
      }
      magic_card_links: {
        Row: {
          card_id: string
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          card_id?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "magic_card_links_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "magic_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      magic_cards: {
        Row: {
          draft: NonNullable<Json>
          id: string
          owner_id: string
          published: Json | null
          published_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          draft?: NonNullable<Json>
          id?: string
          owner_id: string
          published?: Json | null
          published_at?: string | null
          updated_at?: string
        }
        Update: {
          draft?: NonNullable<Json>
          id?: string
          owner_id?: string
          published?: Json | null
          published_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          celebration_id: string | null
          created_at: string
          data: NonNullable<Json>
          id: string
          kind: string
          read_at: string | null
          santa_group_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          celebration_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          kind: string
          read_at?: string | null
          santa_group_id?: string | null
          user_id: string
        }
        Update: {
          celebration_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          kind?: string
          read_at?: string | null
          santa_group_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: false
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_santa_group_id_fkey"
            columns: ["santa_group_id"]
            isOneToOne: false
            referencedRelation: "ss_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      pg_games: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          id: string
          join_code: string
          mode: string
          name: string
          owner_id: string
          round_index: number
          screen_code: string
          status: string
          version: number
        }
        ComputedFields: never
        Insert: {
          config: NonNullable<Json>
          created_at?: string
          id?: string
          join_code: string
          mode: string
          name: string
          owner_id: string
          round_index?: number
          screen_code?: string
          status?: string
          version?: number
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          join_code?: string
          mode?: string
          name?: string
          owner_id?: string
          round_index?: number
          screen_code?: string
          status?: string
          version?: number
        }
        Relationships: []
      }
      pg_players: {
        Row: {
          game_id: string
          id: string
          joined_at: string
          name: string
          score: number
          seat: number
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          id?: string
          joined_at?: string
          name: string
          score?: number
          seat: number
          token_hash: string
        }
        Update: {
          game_id?: string
          id?: string
          joined_at?: string
          name?: string
          score?: number
          seat?: number
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "pg_players_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "pg_games"
            referencedColumns: ["id"]
          },
        ]
      }
      pg_rounds: {
        Row: {
          awarded: number
          game_id: string
          id: string
          options: string[]
          player_id: string | null
          position: number
          prompt: string
          resolved: boolean
          segment: number | null
        }
        ComputedFields: never
        Insert: {
          awarded?: number
          game_id: string
          id?: string
          options: string[]
          player_id?: string | null
          position: number
          prompt: string
          resolved?: boolean
          segment?: number | null
        }
        Update: {
          awarded?: number
          game_id?: string
          id?: string
          options?: string[]
          player_id?: string | null
          position?: number
          prompt?: string
          resolved?: boolean
          segment?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pg_rounds_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "pg_games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pg_rounds_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "pg_players"
            referencedColumns: ["id"]
          },
        ]
      }
      pg_votes: {
        Row: {
          choice: number
          player_id: string
          round_id: string
        }
        ComputedFields: never
        Insert: {
          choice: number
          player_id: string
          round_id: string
        }
        Update: {
          choice?: number
          player_id?: string
          round_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pg_votes_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "pg_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pg_votes_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "pg_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      photo_cleanup_jobs: {
        Row: {
          bucket: string
          created_at: string
          folder: string
          id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          created_at?: string
          folder: string
          id?: string
          owner_id: string
        }
        Update: {
          bucket?: string
          created_at?: string
          folder?: string
          id?: string
          owner_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          display_name: string | null
          effects_level: string | null
          id: string
          locale: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string | null
          effects_level?: string | null
          id: string
          locale?: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string | null
          effects_level?: string | null
          id?: string
          locale?: string
          updated_at?: string
        }
        Relationships: []
      }
      rsvp_rate_limits: {
        Row: {
          calls: number
          token_hash: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          calls?: number
          token_hash: string
          window_start: string
        }
        Update: {
          calls?: number
          token_hash?: string
          window_start?: string
        }
        Relationships: []
      }
      ss_assignments: {
        Row: {
          giver_id: string
          group_id: string
          receiver_id: string
        }
        ComputedFields: never
        Insert: {
          giver_id: string
          group_id: string
          receiver_id: string
        }
        Update: {
          giver_id?: string
          group_id?: string
          receiver_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ss_assignments_giver_id_fkey"
            columns: ["giver_id"]
            isOneToOne: true
            referencedRelation: "ss_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ss_assignments_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "ss_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ss_assignments_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: true
            referencedRelation: "ss_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      ss_exclusions: {
        Row: {
          a_id: string
          b_id: string
          group_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          a_id: string
          b_id: string
          group_id: string
          id?: string
        }
        Update: {
          a_id?: string
          b_id?: string
          group_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ss_exclusions_a_id_fkey"
            columns: ["a_id"]
            isOneToOne: false
            referencedRelation: "ss_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ss_exclusions_b_id_fkey"
            columns: ["b_id"]
            isOneToOne: false
            referencedRelation: "ss_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ss_exclusions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "ss_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      ss_groups: {
        Row: {
          budget_max: number | null
          budget_max_note: string | null
          budget_min: number | null
          celebration_id: string | null
          created_at: string
          currency: string
          drawn_at: string | null
          exchange_at: string | null
          id: string
          join_code: string
          name: string
          owner_id: string
          signup_deadline: string | null
          status: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget_max?: number | null
          budget_max_note?: string | null
          budget_min?: number | null
          celebration_id?: string | null
          created_at?: string
          currency?: string
          drawn_at?: string | null
          exchange_at?: string | null
          id?: string
          join_code?: string
          name: string
          owner_id: string
          signup_deadline?: string | null
          status?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          budget_max?: number | null
          budget_max_note?: string | null
          budget_min?: number | null
          celebration_id?: string | null
          created_at?: string
          currency?: string
          drawn_at?: string | null
          exchange_at?: string | null
          id?: string
          join_code?: string
          name?: string
          owner_id?: string
          signup_deadline?: string | null
          status?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ss_groups_celebration_id_fkey"
            columns: ["celebration_id"]
            isOneToOne: false
            referencedRelation: "celebrations"
            referencedColumns: ["id"]
          },
        ]
      }
      ss_message_audit: {
        Row: {
          action: string
          actor_id: string
          actor_kind: string
          at: string
          from_status: string
          id: number
          message_id: string
          to_status: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          actor_kind: string
          at?: string
          from_status: string
          id?: never
          message_id: string
          to_status: string
        }
        Update: {
          action?: string
          actor_id?: string
          actor_kind?: string
          at?: string
          from_status?: string
          id?: never
          message_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ss_message_audit_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "ss_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      ss_messages: {
        Row: {
          body: string
          client_key: string
          created_at: string
          decided_at: string | null
          draw_stamp: string
          giver_id: string
          group_id: string
          id: string
          receiver_id: string
          reported_at: string | null
          status: string
          version: number
          ss_msg_current: boolean | null
        }
        ComputedFields: "ss_msg_current"
        Insert: {
          body: string
          client_key: string
          created_at?: string
          decided_at?: string | null
          draw_stamp: string
          giver_id: string
          group_id: string
          id?: string
          receiver_id: string
          reported_at?: string | null
          status?: string
          version?: number
        }
        Update: {
          body?: string
          client_key?: string
          created_at?: string
          decided_at?: string | null
          draw_stamp?: string
          giver_id?: string
          group_id?: string
          id?: string
          receiver_id?: string
          reported_at?: string | null
          status?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "ss_messages_giver_id_fkey"
            columns: ["giver_id"]
            isOneToOne: false
            referencedRelation: "ss_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ss_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "ss_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ss_messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "ss_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      ss_participants: {
        Row: {
          created_at: string
          display_name: string
          group_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          group_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          group_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ss_participants_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "ss_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      ss_wishlist_items: {
        Row: {
          created_at: string
          id: string
          note: string | null
          participant_id: string
          title: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          participant_id: string
          title: string
          url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          participant_id?: string
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ss_wishlist_items_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "ss_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      tq_answers: {
        Row: {
          answered_at: string
          choice: number
          game_id: string
          player_id: string
          points: number
          position: number
        }
        ComputedFields: never
        Insert: {
          answered_at?: string
          choice: number
          game_id: string
          player_id: string
          points?: number
          position: number
        }
        Update: {
          answered_at?: string
          choice?: number
          game_id?: string
          player_id?: string
          points?: number
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "tq_answers_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "tq_games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tq_answers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "tq_players"
            referencedColumns: ["id"]
          },
        ]
      }
      tq_games: {
        Row: {
          created_at: string
          current_index: number
          ended_at: string | null
          id: string
          join_code: string
          max_players: number
          name: string
          owner_id: string
          question_deadline: string | null
          question_started_at: string | null
          screen_code: string
          seconds_per_question: number
          status: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_index?: number
          ended_at?: string | null
          id?: string
          join_code: string
          max_players?: number
          name: string
          owner_id: string
          question_deadline?: string | null
          question_started_at?: string | null
          screen_code?: string
          seconds_per_question?: number
          status?: string
          version?: number
        }
        Update: {
          created_at?: string
          current_index?: number
          ended_at?: string | null
          id?: string
          join_code?: string
          max_players?: number
          name?: string
          owner_id?: string
          question_deadline?: string | null
          question_started_at?: string | null
          screen_code?: string
          seconds_per_question?: number
          status?: string
          version?: number
        }
        Relationships: []
      }
      tq_players: {
        Row: {
          game_id: string
          id: string
          joined_at: string
          last_seen_at: string
          name: string
          score: number
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          id?: string
          joined_at?: string
          last_seen_at?: string
          name: string
          score?: number
          token_hash: string
        }
        Update: {
          game_id?: string
          id?: string
          joined_at?: string
          last_seen_at?: string
          name?: string
          score?: number
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "tq_players_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "tq_games"
            referencedColumns: ["id"]
          },
        ]
      }
      tq_questions: {
        Row: {
          correct: number
          game_id: string
          id: string
          options: string[]
          position: number
          prompt: string
        }
        ComputedFields: never
        Insert: {
          correct: number
          game_id: string
          id?: string
          options: string[]
          position: number
          prompt: string
        }
        Update: {
          correct?: number
          game_id?: string
          id?: string
          options?: string[]
          position?: number
          prompt?: string
        }
        Relationships: [
          {
            foreignKeyName: "tq_questions_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "tq_games"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      we_events: {
        Row: {
          actor_id: string | null
          created_at: string
          from_id: string | null
          game_id: string
          gift_id: string | null
          id: number
          kind: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          from_id?: string | null
          game_id: string
          gift_id?: string | null
          id?: number
          kind: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          from_id?: string | null
          game_id?: string
          gift_id?: string | null
          id?: number
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "we_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "we_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "we_events_from_id_fkey"
            columns: ["from_id"]
            isOneToOne: false
            referencedRelation: "we_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "we_events_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "we_games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "we_events_gift_id_fkey"
            columns: ["gift_id"]
            isOneToOne: false
            referencedRelation: "we_gifts"
            referencedColumns: ["id"]
          },
        ]
      }
      we_games: {
        Row: {
          budget_max: number | null
          budget_min: number | null
          created_at: string
          currency: string
          current_player_id: string | null
          ended_at: string | null
          final_swap: boolean
          gift_count: number
          id: string
          join_code: string
          last_steal_by: string | null
          last_steal_from: string | null
          last_steal_gift: string | null
          last_twist: Json | null
          max_players: number
          max_steals: number
          mode: string
          name: string
          order_mode: string
          owner_id: string
          paused_from: string | null
          paused_remaining_ms: number | null
          screen_code: string
          seat_turn: number
          started_at: string | null
          status: string
          turn_deadline: string | null
          turn_seconds: number
          version: number
        }
        ComputedFields: never
        Insert: {
          budget_max?: number | null
          budget_min?: number | null
          created_at?: string
          currency?: string
          current_player_id?: string | null
          ended_at?: string | null
          final_swap?: boolean
          gift_count: number
          id?: string
          join_code: string
          last_steal_by?: string | null
          last_steal_from?: string | null
          last_steal_gift?: string | null
          last_twist?: Json | null
          max_players: number
          max_steals?: number
          mode?: string
          name: string
          order_mode?: string
          owner_id: string
          paused_from?: string | null
          paused_remaining_ms?: number | null
          screen_code?: string
          seat_turn?: number
          started_at?: string | null
          status?: string
          turn_deadline?: string | null
          turn_seconds?: number
          version?: number
        }
        Update: {
          budget_max?: number | null
          budget_min?: number | null
          created_at?: string
          currency?: string
          current_player_id?: string | null
          ended_at?: string | null
          final_swap?: boolean
          gift_count?: number
          id?: string
          join_code?: string
          last_steal_by?: string | null
          last_steal_from?: string | null
          last_steal_gift?: string | null
          last_twist?: Json | null
          max_players?: number
          max_steals?: number
          mode?: string
          name?: string
          order_mode?: string
          owner_id?: string
          paused_from?: string | null
          paused_remaining_ms?: number | null
          screen_code?: string
          seat_turn?: number
          started_at?: string | null
          status?: string
          turn_deadline?: string | null
          turn_seconds?: number
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "we_games_current_fk"
            columns: ["current_player_id"]
            isOneToOne: false
            referencedRelation: "we_players"
            referencedColumns: ["id"]
          },
        ]
      }
      we_gifts: {
        Row: {
          description: string | null
          game_id: string
          id: string
          number: number
          opened_by: string | null
          owner_id: string | null
          photo_path: string | null
          status: string
          steal_count: number
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          game_id: string
          id?: string
          number: number
          opened_by?: string | null
          owner_id?: string | null
          photo_path?: string | null
          status?: string
          steal_count?: number
        }
        Update: {
          description?: string | null
          game_id?: string
          id?: string
          number?: number
          opened_by?: string | null
          owner_id?: string | null
          photo_path?: string | null
          status?: string
          steal_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "we_gifts_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "we_games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "we_gifts_opened_by_fkey"
            columns: ["opened_by"]
            isOneToOne: false
            referencedRelation: "we_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "we_gifts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "we_players"
            referencedColumns: ["id"]
          },
        ]
      }
      we_players: {
        Row: {
          game_id: string
          id: string
          joined_at: string
          last_seen_at: string
          name: string
          seat: number | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          id?: string
          joined_at?: string
          last_seen_at?: string
          name: string
          seat?: number | null
          token_hash: string
        }
        Update: {
          game_id?: string
          id?: string
          joined_at?: string
          last_seen_at?: string
          name?: string
          seat?: number | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "we_players_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "we_games"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_erase_ai: { Args: { _user: string }; Returns: undefined }
      account_erase_data: { Args: { _user: string }; Returns: undefined }
      add_cohost: {
        Args: { _celebration_id: string; _email: string }
        Returns: string
      }
      admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      ai_credit_status: { Args: Record<PropertyKey, never>; Returns: Json }
      ai_refund_credit: {
        Args: { _id: string; _user: string }
        Returns: undefined
      }
      ai_take_credit: { Args: { _feature: string }; Returns: string }
      bg_claim: { Args: { _token: string }; Returns: string }
      bg_create_game: { Args: { _name: string }; Returns: string }
      bg_has_line: { Args: { _marks: number[] }; Returns: boolean }
      bg_host_state: { Args: { _game: string }; Returns: Json }
      bg_host_step: {
        Args: { _action: string; _game: string; _version: number }
        Returns: string
      }
      bg_join: { Args: { _code: string; _name: string }; Returns: Json }
      bg_lookup: { Args: { _code: string }; Returns: Json }
      bg_mark: { Args: { _cell: number; _token: string }; Returns: string }
      bg_player_by_token: {
        Args: { _token: string }
        Returns: {
          bingo_at: string | null
          bingo_rank: number | null
          card: number[]
          false_claims: number
          game_id: string
          id: string
          joined_at: string
          marks: number[]
          name: string
          token_hash: string
        }
        SetofOptions: {
          from: "*"
          to: "bg_players"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      bg_screen: { Args: { _code: string }; Returns: Json }
      bg_snapshot: {
        Args: { _audience: string; _game: string; _player: string }
        Returns: Json
      }
      bg_state: { Args: { _token: string }; Returns: Json }
      billing_has_premium: { Args: { _user: string }; Returns: boolean }
      claim_invitation: { Args: { _token: string }; Returns: string }
      create_guest_link: { Args: { _guest_id: string }; Returns: string }
      gen_short_slug: { Args: Record<PropertyKey, never>; Returns: string }
      get_group_invitation: { Args: { _token: string }; Returns: Json }
      get_invitation_by_token: { Args: { _token: string }; Returns: Json }
      gl_create: { Args: { _celebration_id: string }; Returns: string }
      gl_status: { Args: { _celebration_id: string }; Returns: Json }
      gl_update: {
        Args: {
          _active: boolean
          _celebration_id: string
          _max_guests: number
          _max_plus_ones: number
        }
        Returns: undefined
      }
      guest_link_status: {
        Args: { _celebration_id: string }
        Returns: {
          active: boolean
          expires_at: string
          guest_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hash_invite_token: { Args: { _token: string }; Returns: string }
      invitation_claim_state: { Args: { _token: string }; Returns: string }
      is_celebration_host: {
        Args: { _celebration_id: string; _uid: string }
        Returns: boolean
      }
      is_celebration_participant: {
        Args: { _cid: string; _uid: string }
        Returns: boolean
      }
      is_ss_member: { Args: { _group: string; _uid: string }; Returns: boolean }
      is_ss_open: { Args: { _group: string }; Returns: boolean }
      is_ss_organizer: {
        Args: { _group: string; _uid: string }
        Returns: boolean
      }
      jg_advent_create: {
        Args: { _cid: string; _title: string; _year: number }
        Returns: string
      }
      jg_advent_open: {
        Args: { _calendar: string; _day: number }
        Returns: Json
      }
      jg_advent_save: {
        Args: {
          _calendar: string
          _day: number
          _message: string
          _title: string
        }
        Returns: string
      }
      jg_advent_state: { Args: { _cid: string }; Returns: Json }
      jg_capsule_add: {
        Args: { _capsule: string; _message: string }
        Returns: string
      }
      jg_capsule_create: {
        Args: { _cid: string; _opens_at: string; _title: string }
        Returns: string
      }
      jg_capsule_state: { Args: { _cid: string }; Returns: Json }
      jg_spaces: { Args: Record<PropertyKey, never>; Returns: Json }
      jg_tree: { Args: { _cid: string }; Returns: Json }
      jolly_voice_refund: {
        Args: { _id: string; _user: string }
        Returns: undefined
      }
      jolly_voice_take: { Args: Record<PropertyKey, never>; Returns: Json }
      list_cohosts: {
        Args: { _celebration_id: string }
        Returns: {
          display_name: string
          role: string
          user_id: string
        }[]
      }
      mc_clean_text: { Args: { _text: string }; Returns: string }
      mc_delete: { Args: { _id: string }; Returns: undefined }
      mc_publish: { Args: { _id: string }; Returns: string }
      mc_read: { Args: { _token: string }; Returns: Json }
      mc_regenerate: { Args: { _id: string }; Returns: string }
      mc_revoke: { Args: { _id: string }; Returns: undefined }
      mc_save: { Args: { _draft: Json; _id: string }; Returns: string }
      mc_validate: {
        Args: { _card: string; _d: Json; _owner: string }
        Returns: boolean
      }
      memory_album: { Args: { _cid: string }; Returns: Json }
      my_invitations: { Args: Record<PropertyKey, never>; Returns: Json }
      my_memory_albums: { Args: Record<PropertyKey, never>; Returns: Json }
      my_rsvp: { Args: { _guest_id: string; _status: string }; Returns: string }
      party_leaderboards: { Args: Record<PropertyKey, never>; Returns: Json }
      party_screens: { Args: Record<PropertyKey, never>; Returns: Json }
      pg_create: {
        Args: { _config: Json; _mode: string; _name: string }
        Returns: string
      }
      pg_host: { Args: { _game: string }; Returns: Json }
      pg_join: { Args: { _code: string; _name: string }; Returns: Json }
      pg_lookup: { Args: { _code: string }; Returns: Json }
      pg_player: {
        Args: { _token: string }
        Returns: {
          game_id: string
          id: string
          joined_at: string
          name: string
          score: number
          seat: number
          token_hash: string
        }
        SetofOptions: {
          from: "*"
          to: "pg_players"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pg_screen: { Args: { _code: string }; Returns: Json }
      pg_snapshot: {
        Args: { _audience: string; _game: string; _player: string }
        Returns: Json
      }
      pg_state: { Args: { _token: string }; Returns: Json }
      pg_step: {
        Args: { _action: string; _game: string; _version: number }
        Returns: string
      }
      pg_vote: {
        Args: { _choice: number; _round: string; _token: string }
        Returns: string
      }
      revoke_guest_link: { Args: { _guest_id: string }; Returns: undefined }
      ss_am_moderator: { Args: Record<PropertyKey, never>; Returns: boolean }
      ss_check_draw: { Args: { _group: string }; Returns: string }
      ss_compute_matching: { Args: { _group: string }; Returns: Json }
      ss_draw_summary: { Args: { _group: string }; Returns: Json }
      ss_gives_to: {
        Args: { _receiver: string; _uid: string }
        Returns: boolean
      }
      ss_group_by_code: { Args: { _code: string }; Returns: Json }
      ss_guest_join: {
        Args: { _code: string; _display_name: string }
        Returns: Json
      }
      ss_guest_links: { Args: { _group: string }; Returns: Json }
      ss_guest_mark_seen: { Args: { _token: string }; Returns: undefined }
      ss_guest_view: { Args: { _token: string }; Returns: Json }
      ss_guest_wish_add: {
        Args: { _note: string; _title: string; _token: string; _url: string }
        Returns: string
      }
      ss_guest_wish_delete: {
        Args: { _token: string; _wish: string }
        Returns: string
      }
      ss_i_give_to: { Args: { _receiver: string }; Returns: boolean }
      ss_is_mine: { Args: { _participant: string }; Returns: boolean }
      ss_join: {
        Args: { _code: string; _display_name: string }
        Returns: string
      }
      ss_mod_act: {
        Args: { _action: string; _message: string; _version: number }
        Returns: string
      }
      ss_mod_queue: {
        Args: { _before?: string; _group?: string; _limit?: number }
        Returns: Json
      }
      ss_msg_current: {
        Args: {
          _m: Omit<
            Database["public"]["Tables"]["ss_messages"]["Row"],
            Database["public"]["Tables"]["ss_messages"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      ss_msg_inbox: { Args: { _group: string }; Returns: Json }
      ss_msg_report: { Args: { _message: string }; Returns: string }
      ss_msg_send: {
        Args: { _body: string; _client_key: string; _group: string }
        Returns: Json
      }
      ss_msg_sent: { Args: { _group: string }; Returns: Json }
      ss_notify: { Args: { _group: string; _kind: string }; Returns: undefined }
      ss_participant_user: { Args: { _participant: string }; Returns: string }
      ss_mark_seen: { Args: { _group: string }; Returns: undefined }
      ss_reopen: { Args: { _group: string }; Returns: string }
      ss_run_draw: { Args: { _group: string }; Returns: string }
      ss_seen_status: { Args: { _group: string }; Returns: Json }
      submit_group_rsvp: {
        Args: {
          _bringing: string
          _dietary_notes: string
          _email: string
          _message: string
          _name: string
          _phone: string
          _plus_ones: number
          _status: string
          _token: string
        }
        Returns: Json
      }
      submit_rsvp: {
        Args: {
          _bringing: string
          _dietary_notes: string
          _message: string
          _plus_ones: number
          _status: string
          _token: string
        }
        Returns: string
      }
      tq_answer: {
        Args: { _choice: number; _position: number; _token: string }
        Returns: string
      }
      tq_create_game: {
        Args: { _name: string; _questions: Json; _seconds: number }
        Returns: string
      }
      tq_host_state: { Args: { _game: string }; Returns: Json }
      tq_host_step: {
        Args: { _action: string; _game: string; _version: number }
        Returns: string
      }
      tq_join: { Args: { _code: string; _name: string }; Returns: Json }
      tq_lookup: { Args: { _code: string }; Returns: Json }
      tq_player_by_token: {
        Args: { _token: string }
        Returns: {
          game_id: string
          id: string
          joined_at: string
          last_seen_at: string
          name: string
          score: number
          token_hash: string
        }
        SetofOptions: {
          from: "*"
          to: "tq_players"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      tq_screen: { Args: { _code: string }; Returns: Json }
      tq_snapshot: {
        Args: { _audience: string; _game: string; _player: string }
        Returns: Json
      }
      tq_state: { Args: { _token: string }; Returns: Json }
      tq_tick: { Args: { _game: string }; Returns: undefined }
      unclaim_invitation: { Args: { _guest_id: string }; Returns: undefined }
      we_advance: { Args: { _game: string }; Returns: undefined }
      we_create_game: {
        Args: {
          _budget_max: number
          _budget_min: number
          _currency: string
          _final_swap: boolean
          _gift_count: number
          _max_players: number
          _max_steals: number
          _name: string
          _order_mode: string
          _turn_seconds: number
        }
        Returns: string
      }
      we_describe: {
        Args: { _gift: string; _text: string; _token: string }
        Returns: string
      }
      we_end: { Args: { _game: string }; Returns: string }
      we_final_swap: {
        Args: { _gift: string; _token: string; _version: number }
        Returns: string
      }
      we_gen_code: { Args: Record<PropertyKey, never>; Returns: string }
      we_host_state: { Args: { _game: string }; Returns: Json }
      we_is_host: { Args: { _game: string }; Returns: boolean }
      we_join: { Args: { _code: string; _name: string }; Returns: Json }
      we_lookup: { Args: { _code: string }; Returns: Json }
      we_new_seat_link: {
        Args: { _game: string; _player: string }
        Returns: string
      }
      we_open: {
        Args: { _gift: string; _token: string; _version: number }
        Returns: string
      }
      we_open_for: {
        Args: { _game: string; _gift: string; _kind: string; _player: string }
        Returns: undefined
      }
      we_pause: { Args: { _game: string }; Returns: string }
      we_photo_target: {
        Args: { _gift: string; _token: string }
        Returns: string
      }
      we_player_by_token: {
        Args: { _token: string }
        Returns: {
          game_id: string
          id: string
          joined_at: string
          last_seen_at: string
          name: string
          seat: number | null
          token_hash: string
        }
        SetofOptions: {
          from: "*"
          to: "we_players"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      we_remove_player: {
        Args: { _game: string; _player: string }
        Returns: string
      }
      we_resume: { Args: { _game: string }; Returns: string }
      we_rotate: { Args: { _dir: number; _game: string }; Returns: undefined }
      we_screen: { Args: { _code: string }; Returns: Json }
      we_set_mode: { Args: { _game: string; _mode: string }; Returns: string }
      we_set_order: {
        Args: { _game: string; _players: string[] }
        Returns: string
      }
      we_set_photo: {
        Args: { _gift: string; _path: string }
        Returns: undefined
      }
      we_skip: { Args: { _game: string; _version: number }; Returns: string }
      we_snapshot: {
        Args: { _audience: string; _game: string; _me: string }
        Returns: Json
      }
      we_start: { Args: { _game: string }; Returns: string }
      we_state: { Args: { _token: string }; Returns: Json }
      we_steal: {
        Args: { _gift: string; _token: string; _version: number }
        Returns: string
      }
      we_tick: { Args: { _game: string }; Returns: undefined }
      we_twist: {
        Args: { _action?: string; _game: string; _version: number }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "moderator"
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
      app_role: ["admin", "moderator"],
    },
  },
} as const
