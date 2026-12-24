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
          recurrence: "daily" | "weekdays" | "weekly" | "monthly" | "custom" | null;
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
          recurrence?: "daily" | "weekdays" | "weekly" | "monthly" | "custom" | null;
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
          recurrence?: "daily" | "weekdays" | "weekly" | "monthly" | "custom" | null;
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
      stock_items: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          category: string | null;
          quantity: number;
          days_per_unit: number;
          min_quantity: number;
          last_counted_on: string;
          last_notified_on: string | null;
          buy_task_id: string | null;
          photo_path: string | null;
          emoji: string | null;
          unit: StockUnit;
          price: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          category?: string | null;
          quantity?: number;
          days_per_unit: number;
          min_quantity?: number;
          last_counted_on: string;
          last_notified_on?: string | null;
          buy_task_id?: string | null;
          photo_path?: string | null;
          emoji?: string | null;
          unit?: StockUnit;
          price?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          category?: string | null;
          quantity?: number;
          days_per_unit?: number;
          min_quantity?: number;
          last_counted_on?: string;
          last_notified_on?: string | null;
          buy_task_id?: string | null;
          photo_path?: string | null;
          emoji?: string | null;
          unit?: StockUnit;
          price?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      stock_events: {
        Row: {
          id: string;
          user_id: string;
          item_id: string;
          type: "compra" | "acabou" | "contagem";
          quantity: number;
          observed_days_per_unit: number | null;
          occurred_on: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          item_id: string;
          type: "compra" | "acabou" | "contagem";
          quantity: number;
          observed_days_per_unit?: number | null;
          occurred_on: string;
          created_at?: string;
        };
        Update: {
          item_id?: string;
          type?: "compra" | "acabou" | "contagem";
          quantity?: number;
          observed_days_per_unit?: number | null;
          occurred_on?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at?: string;
        };
        Update: {
          endpoint?: string;
          p256dh?: string;
          auth?: string;
        };
        Relationships: [];
      };
      mural_cards: {
        Row: {
          id: string;
          user_id: string;
          photo_id: string;
          theme: string;
          golden: boolean;
          task_id: string | null;
          revealed_on: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          photo_id: string;
          theme: string;
          golden?: boolean;
          task_id?: string | null;
          revealed_on: string;
          created_at?: string;
        };
        Update: {
          photo_id?: string;
          theme?: string;
          golden?: boolean;
          task_id?: string | null;
          revealed_on?: string;
        };
        Relationships: [];
      };
      goal_months: {
        Row: {
          id: string;
          user_id: string;
          month: string;
          goals: string[];
          report: Json | null;
          report_written_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          month: string;
          goals: string[];
          report?: Json | null;
          report_written_at?: string | null;
          created_at?: string;
        };
        Update: {
          report?: Json | null;
          report_written_at?: string | null;
        };
        Relationships: [];
      };
      goal_checks: {
        Row: {
          user_id: string;
          day: string;
          goal_index: number;
          created_at: string;
        };
        Insert: {
          user_id: string;
          day: string;
          goal_index: number;
          created_at?: string;
        };
        Update: never;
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
export type StockItem = Tables<"stock_items">;
export type StockEvent = Tables<"stock_events">;
export type PushSubscriptionRow = Tables<"push_subscriptions">;
export type MuralCard = Tables<"mural_cards">;
export type GoalMonth = Tables<"goal_months">;
export type GoalCheckRow = Tables<"goal_checks">;
export type StockEventType = "compra" | "acabou" | "contagem";
export type StockUnit = "un" | "kg" | "L";
export type TaskCategory = "domestico" | "estudos" | "trabalho" | "compromissos" | "outros";
