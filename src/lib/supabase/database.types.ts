
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "board_cards": {
                  Row: {
                    "board_id": string,"created_at": string,"shared_frame": string | null,"shared_pinned": boolean,"shared_position": number | null,"shared_size": string | null,"todo_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board_id": string,"created_at"?: string,"shared_frame"?: string | null,"shared_pinned"?: boolean,"shared_position"?: number | null,"shared_size"?: string | null,"todo_id": string
                  }
                  Update: {
                    "board_id"?: string,"created_at"?: string,"shared_frame"?: string | null,"shared_pinned"?: boolean,"shared_position"?: number | null,"shared_size"?: string | null,"todo_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "board_cards_board_id_fkey"
      columns: ["board_id"]
isOneToOne: false
      referencedRelation: "boards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "board_cards_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"board_invites": {
                  Row: {
                    "accepted_at": string | null,"accepted_by": string | null,"board_id": string,"created_at": string,"declined_at": string | null,"id": string,"invited_email": string,"revoked_at": string | null,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"board_id": string,"created_at"?: string,"declined_at"?: string | null,"id"?: string,"invited_email": string,"revoked_at"?: string | null,"token_hash": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"board_id"?: string,"created_at"?: string,"declined_at"?: string | null,"id"?: string,"invited_email"?: string,"revoked_at"?: string | null,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "board_invites_board_id_fkey"
      columns: ["board_id"]
isOneToOne: false
      referencedRelation: "boards"
      referencedColumns: ["id"]
    }
                  ]
                },"board_links": {
                  Row: {
                    "board_id": string,"created_at": string,"id": string,"revoked_at": string | null,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board_id": string,"created_at"?: string,"id"?: string,"revoked_at"?: string | null,"token_hash": string
                  }
                  Update: {
                    "board_id"?: string,"created_at"?: string,"id"?: string,"revoked_at"?: string | null,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "board_links_board_id_fkey"
      columns: ["board_id"]
isOneToOne: false
      referencedRelation: "boards"
      referencedColumns: ["id"]
    }
                  ]
                },"board_member_sorts": {
                  Row: {
                    "board_id": string,"sort": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board_id": string,"sort"?: string,"user_id": string
                  }
                  Update: {
                    "board_id"?: string,"sort"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "board_member_sorts_board_id_fkey"
      columns: ["board_id"]
isOneToOne: false
      referencedRelation: "boards"
      referencedColumns: ["id"]
    }
                  ]
                },"board_members": {
                  Row: {
                    "board_id": string,"end_reason": string | null,"ended_at": string | null,"joined_at": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board_id": string,"end_reason"?: string | null,"ended_at"?: string | null,"joined_at"?: string,"role"?: string,"user_id": string
                  }
                  Update: {
                    "board_id"?: string,"end_reason"?: string | null,"ended_at"?: string | null,"joined_at"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "board_members_board_id_fkey"
      columns: ["board_id"]
isOneToOne: false
      referencedRelation: "boards"
      referencedColumns: ["id"]
    }
                  ]
                },"board_preferences": {
                  Row: {
                    "default_color": string | null,"default_name": string | null,"default_surface": string | null,"default_surface_tint": string | null,"drop_pins": string,"sort": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "default_color"?: string | null,"default_name"?: string | null,"default_surface"?: string | null,"default_surface_tint"?: string | null,"drop_pins"?: string,"sort"?: string,"user_id"?: string
                  }
                  Update: {
                    "default_color"?: string | null,"default_name"?: string | null,"default_surface"?: string | null,"default_surface_tint"?: string | null,"drop_pins"?: string,"sort"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"boards": {
                  Row: {
                    "color": string,"created_at": string,"id": string,"name": string,"position": number,"share_order": boolean,"share_styling": boolean,"sort": string,"surface": string,"surface_tint": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color": string,"created_at"?: string,"id"?: string,"name": string,"position": number,"share_order"?: boolean,"share_styling"?: boolean,"sort"?: string,"surface"?: string,"surface_tint"?: string,"user_id"?: string
                  }
                  Update: {
                    "color"?: string,"created_at"?: string,"id"?: string,"name"?: string,"position"?: number,"share_order"?: boolean,"share_styling"?: boolean,"sort"?: string,"surface"?: string,"surface_tint"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"invite_contacts": {
                  Row: {
                    "canonical": string,"email": string,"last_invited_at": string,"owner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "canonical": string,"email": string,"last_invited_at": string,"owner_id": string
                  }
                  Update: {
                    "canonical"?: string,"email"?: string,"last_invited_at"?: string,"owner_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"invite_email_attempts": {
                  Row: {
                    "created_at": string,"id": number,"invite_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"invite_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"invite_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invite_email_attempts_invite_id_fkey"
      columns: ["invite_id"]
isOneToOne: true
      referencedRelation: "todo_invites"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "actor_name": string,"actor_names": (string)[],"comment_count": number,"created_at": string,"email_attempts": number,"email_dropped_at": string | null,"email_due_at": string | null,"email_sent_at": string | null,"first_entry_id": number | null,"id": number,"kind": string,"read_at": string | null,"todo_id": string | null,"todo_title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_name": string,"actor_names"?: (string)[],"comment_count"?: number,"created_at"?: string,"email_attempts"?: number,"email_dropped_at"?: string | null,"email_due_at"?: string | null,"email_sent_at"?: string | null,"first_entry_id"?: number | null,"id"?: never,"kind": string,"read_at"?: string | null,"todo_id"?: string | null,"todo_title": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "actor_name"?: string,"actor_names"?: (string)[],"comment_count"?: number,"created_at"?: string,"email_attempts"?: number,"email_dropped_at"?: string | null,"email_due_at"?: string | null,"email_sent_at"?: string | null,"first_entry_id"?: number | null,"id"?: never,"kind"?: string,"read_at"?: string | null,"todo_id"?: string | null,"todo_title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"display_name": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"display_name": string,"id": string
                  }
                  Update: {
                    "avatar_url"?: string | null,"display_name"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"todo_activity": {
                  Row: {
                    "actor_id": string | null,"actor_name": string | null,"created_at": string,"entry_id": number | null,"id": number,"invite_id": string | null,"kind": string,"next": string | null,"previous": string | null,"subject_id": string | null,"subject_name": string | null,"todo_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"actor_name"?: string | null,"created_at"?: string,"entry_id"?: number | null,"id"?: never,"invite_id"?: string | null,"kind": string,"next"?: string | null,"previous"?: string | null,"subject_id"?: string | null,"subject_name"?: string | null,"todo_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"actor_name"?: string | null,"created_at"?: string,"entry_id"?: number | null,"id"?: never,"invite_id"?: string | null,"kind"?: string,"next"?: string | null,"previous"?: string | null,"subject_id"?: string | null,"subject_name"?: string | null,"todo_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_activity_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: false
      referencedRelation: "todo_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "todo_activity_invite_id_fkey"
      columns: ["invite_id"]
isOneToOne: false
      referencedRelation: "todo_invites"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "todo_activity_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_assignees": {
                  Row: {
                    "created_at": string,"todo_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"todo_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"todo_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_assignees_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_attachments": {
                  Row: {
                    "added_by": string | null,"created_at": string,"id": string,"name": string,"todo_id": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_by"?: string | null,"created_at"?: string,"id"?: string,"name": string,"todo_id": string,"url": string
                  }
                  Update: {
                    "added_by"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"todo_id"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_attachments_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_boards": {
                  Row: {
                    "board_id": string,"todo_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board_id": string,"todo_id": string,"user_id"?: string
                  }
                  Update: {
                    "board_id"?: string,"todo_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_boards_board_id_fkey"
      columns: ["board_id"]
isOneToOne: false
      referencedRelation: "boards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "todo_boards_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_entries": {
                  Row: {
                    "author_id": string | null,"author_name": string,"body": string | null,"created_at": string,"deleted_at": string | null,"edited_at": string | null,"id": number,"kind": string,"todo_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"author_name": string,"body"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"edited_at"?: string | null,"id"?: never,"kind"?: string,"todo_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"author_name"?: string,"body"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"edited_at"?: string | null,"id"?: never,"kind"?: string,"todo_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_entries_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_frames": {
                  Row: {
                    "frame": string,"todo_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "frame": string,"todo_id": string,"user_id"?: string
                  }
                  Update: {
                    "frame"?: string,"todo_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_frames_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_invite_assignees": {
                  Row: {
                    "invite_id": string,"todo_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "invite_id": string,"todo_id": string
                  }
                  Update: {
                    "invite_id"?: string,"todo_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_invite_assignees_invite_id_fkey"
      columns: ["invite_id"]
isOneToOne: false
      referencedRelation: "todo_invites"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "todo_invite_assignees_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_invites": {
                  Row: {
                    "accepted_at": string | null,"accepted_by": string | null,"created_at": string,"declined_at": string | null,"id": string,"invited_email": string,"revoked_at": string | null,"todo_id": string,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"declined_at"?: string | null,"id"?: string,"invited_email": string,"revoked_at"?: string | null,"todo_id": string,"token_hash": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"declined_at"?: string | null,"id"?: string,"invited_email"?: string,"revoked_at"?: string | null,"todo_id"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_invites_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_links": {
                  Row: {
                    "created_at": string,"id": string,"revoked_at": string | null,"todo_id": string,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"revoked_at"?: string | null,"todo_id": string,"token_hash": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"revoked_at"?: string | null,"todo_id"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_links_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_members": {
                  Row: {
                    "end_reason": string | null,"ended_at": string | null,"joined_at": string,"todo_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "end_reason"?: string | null,"ended_at"?: string | null,"joined_at"?: string,"todo_id": string,"user_id": string
                  }
                  Update: {
                    "end_reason"?: string | null,"ended_at"?: string | null,"joined_at"?: string,"todo_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_members_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_pins": {
                  Row: {
                    "created_at": string,"todo_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"todo_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"todo_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_pins_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_positions": {
                  Row: {
                    "position": number,"todo_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "position": number,"todo_id": string,"user_id"?: string
                  }
                  Update: {
                    "position"?: number,"todo_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_positions_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todo_sizes": {
                  Row: {
                    "size": string,"todo_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "size": string,"todo_id": string,"user_id"?: string
                  }
                  Update: {
                    "size"?: string,"todo_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todo_sizes_todo_id_fkey"
      columns: ["todo_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"todos": {
                  Row: {
                    "color": string,"created_at": string,"description": string | null,"description_version": number,"due_date": string | null,"id": string,"kind": string,"owner_id": string,"paper": string,"parent_id": string | null,"status": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string,"created_at"?: string,"description"?: string | null,"description_version"?: number,"due_date"?: string | null,"id"?: string,"kind"?: string,"owner_id"?: string,"paper"?: string,"parent_id"?: string | null,"status"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "color"?: string,"created_at"?: string,"description"?: string | null,"description_version"?: number,"due_date"?: string | null,"id"?: string,"kind"?: string,"owner_id"?: string,"paper"?: string,"parent_id"?: string | null,"status"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "todos_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "todos"
      referencedColumns: ["id"]
    }
                  ]
                },"user_settings": {
                  Row: {
                    "locale": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "locale"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "locale"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_share":
{ Args: { "p_token": string }; Returns: boolean
                           },
"add_attachment":
{ Args: { "p_name": string,"p_todo_id": string,"p_url": string }; Returns: string
                           },
"add_comment":
{ Args: { "p_body": string,"p_todo_id": string }; Returns: number
                           },
"add_subtask":
{ Args: { "p_kind"?: string,"p_parent_id": string,"p_title": string }; Returns: string
                           },
"assign_todo":
{ Args: { "p_todo_id": string,"p_user_id": string }; Returns: undefined
                           },
"claim_due_emails":
{ Args: { "p_limit"?: number }; Returns: {
              "actor_name": string,"actor_names": (string)[],"comment_count": number,"details": Json,"email": string,"id": number,"kind": string,"todo_id": string,"todo_title": string
            }[]
                           },
"claim_invite_email":
{ Args: { "p_invite_id": string }; Returns: Json
                           },
"delete_comment":
{ Args: { "p_id": number }; Returns: boolean
                           },
"edit_comment":
{ Args: { "p_body": string,"p_id": number }; Returns: boolean
                           },
"get_share_preview":
{ Args: { "p_token": string }; Returns: Json
                           },
"import_card":
{ Args: { "p_card": Json,"p_parent": string,"p_place": Json }; Returns: undefined
                           },
"import_plan":
{ Args: { "p_plan": Json }; Returns: string
                           },
"invite_has_account":
{ Args: { "p_invite_id": string }; Returns: boolean
                           },
"invite_to_todo":
{ Args: { "p_email": string,"p_todo_id": string,"p_token_hash": string }; Returns: Json
                           },
"leave_todo":
{ Args: { "p_todo_id": string }; Returns: undefined
                           },
"mark_comments_read":
{ Args: { "p_todo_id": string }; Returns: number
                           },
"mark_email_failed":
{ Args: { "p_id": number }; Returns: undefined
                           },
"mark_email_sent":
{ Args: { "p_id": number }; Returns: undefined
                           },
"reject_share":
{ Args: { "p_token": string }; Returns: boolean
                           },
"remove_attachment":
{ Args: { "p_id": string }; Returns: boolean
                           },
"remove_member":
{ Args: { "p_todo_id": string,"p_user_id": string }; Returns: undefined
                           },
"replace_todo_link":
{ Args: { "p_todo_id": string,"p_token_hash": string }; Returns: undefined
                           },
"set_card_kind":
{ Args: { "p_kind": string,"p_todo_id": string }; Returns: undefined
                           },
"set_invite_assigned":
{ Args: { "p_assigned": boolean,"p_invite_id": string,"p_todo_id": string }; Returns: undefined
                           },
"set_todo_description":
{ Args: { "p_description": string,"p_todo_id": string,"p_version": number }; Returns: boolean
                           },
"set_todo_status":
{ Args: { "p_status": string,"p_todo_id": string }; Returns: undefined
                           },
"todo_overview":
{ Args: Record<PropertyKey, never>; Returns: {
              "board_people": (string)[],"manages": boolean,"parent_id": string,"people": (string)[],"todo_id": string
            }[]
                           },
"turn_off_todo_link":
{ Args: { "p_todo_id": string }; Returns: undefined
                           },
"unassign_todo":
{ Args: { "p_todo_id": string,"p_user_id": string }; Returns: undefined
                           },
"undo_complete":
{ Args: { "p_todo_id": string }; Returns: boolean
                           },
"withdraw_invite":
{ Args: { "p_invite_id": string }; Returns: undefined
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
