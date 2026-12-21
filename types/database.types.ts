export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          google_calendar_enabled: boolean;
          google_refresh_token: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          google_calendar_enabled?: boolean;
          google_refresh_token?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          display_name?: string | null;
          avatar_url?: string | null;
          google_calendar_enabled?: boolean;
          google_refresh_token?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          color: string;
          status: "active" | "paused" | "completed";
          due_date: string | null;
          order_index: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          color?: string;
          status?: "active" | "paused" | "completed";
          due_date?: string | null;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string | null;
          color?: string;
          status?: "active" | "paused" | "completed";
          due_date?: string | null;
          order_index?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      kanban_columns: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          color: string;
          order_index: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          color?: string;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          color?: string;
          order_index?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          kanban_column_id: string | null;
          project_id: string | null;
          title: string;
          description: string | null;
          status: "todo" | "in_progress" | "done" | "cancelled";
          priority: "low" | "medium" | "high" | "urgent";
          due_date: string | null;
          google_event_id: string | null;
          recurrence: "daily" | "weekly" | "monthly" | "custom" | null;
          recurrence_interval: number | null;
          parent_task_id: string | null;
          order_index: number;
          created_at: string;
          updated_at: string;
          category: "domestico" | "estudos" | "trabalho" | "compromissos" | "outros";
        };
        Insert: {
          id?: string;
          user_id: string;
          kanban_column_id?: string | null;
          project_id?: string | null;
          title: string;
          description?: string | null;
          status?: "todo" | "in_progress" | "done" | "cancelled";
          priority?: "low" | "medium" | "high" | "urgent";
          due_date?: string | null;
          google_event_id?: string | null;
          recurrence?: "daily" | "weekly" | "monthly" | "custom" | null;
          recurrence_interval?: number | null;
          parent_task_id?: string | null;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
          category?: "domestico" | "estudos" | "trabalho" | "compromissos" | "outros";
        };
        Update: {
          kanban_column_id?: string | null;
          project_id?: string | null;
          title?: string;
          description?: string | null;
          status?: "todo" | "in_progress" | "done" | "cancelled";
          priority?: "low" | "medium" | "high" | "urgent";
          due_date?: string | null;
          google_event_id?: string | null;
          recurrence?: "daily" | "weekly" | "monthly" | "custom" | null;
          recurrence_interval?: number | null;
          parent_task_id?: string | null;
          order_index?: number;
          updated_at?: string;
          category?: "domestico" | "estudos" | "trabalho" | "compromissos" | "outros";
        };
        Relationships: [];
      };
      subtasks: {
        Row: {
          id: string;
          task_id: string;
          user_id: string;
          title: string;
          completed: boolean;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          task_id: string;
          user_id: string;
          title: string;
          completed?: boolean;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          title?: string;
          completed?: boolean;
          order_index?: number;
        };
        Relationships: [];
      };
      tags: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          color: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          color?: string;
          created_at?: string;
        };
        Update: {
          name?: string;
          color?: string;
        };
        Relationships: [];
      };
      task_tags: {
        Row: {
          task_id: string;
          tag_id: string;
        };
        Insert: {
          task_id: string;
          tag_id: string;
        };
        Update: never;
        Relationships: [];
      };
      daily_focus: {
        Row: {
          id: string;
          user_id: string;
          task_id: string | null;
          date: string;
          type: "deep" | "quick";
          title: string | null;
          order_index: number;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          task_id?: string | null;
          date?: string;
          type: "deep" | "quick";
          title?: string | null;
          order_index?: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          task_id?: string | null;
          date?: string;
          type?: "deep" | "quick";
          title?: string | null;
          order_index?: number;
          completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      body_logs: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          water_cups: number;
          electrolytes_done: boolean;
          meal_window_closed_at: string | null;
          energy_level: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date?: string;
          water_cups?: number;
          electrolytes_done?: boolean;
          meal_window_closed_at?: string | null;
          energy_level?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          water_cups?: number;
          electrolytes_done?: boolean;
          meal_window_closed_at?: string | null;
          energy_level?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type Task = Tables<"tasks">;
export type Project = Tables<"projects">;
export type Subtask = Tables<"subtasks">;
export type KanbanColumn = Tables<"kanban_columns">;
export type UserProfile = Tables<"user_profiles">;
export type Tag = Tables<"tags">;
export type DailyFocus = Tables<"daily_focus">;
export type BodyLog = Tables<"body_logs">;
export type TaskCategory = "domestico" | "estudos" | "trabalho" | "compromissos" | "outros";
