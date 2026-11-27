// Hand-written to match supabase/migrations. Once the project is linked, replace
// with generated types:  npm run db:types
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type UserRole = "customer" | "admin";
type OrderStatus = "pending" | "in_process" | "delivered" | "rejected" | "cancelled";
type PaymentMethod = "cod" | "card";
type PaymentStatus = "unpaid" | "paid" | "refunded";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          phone: string | null;
          address: string | null;
          role: UserRole;
          status: boolean;
          created_at: string;
        };
        Insert: never; // created by the signup trigger only
        Update: {
          full_name?: string | null;
          phone?: string | null;
          address?: string | null;
          role?: UserRole; // admin only (enforced in DB)
          status?: boolean; // admin only (enforced in DB)
        };
        Relationships: [];
      };
      categories: {
        Row: { id: number; name: string; slug: string; created_at: string };
        Insert: { name: string; slug: string; created_at?: string };
        Update: { name?: string; slug?: string };
        Relationships: [];
      };
      restaurants: {
        Row: {
          id: number;
          category_id: number;
          name: string;
          email: string | null;
          phone: string | null;
          url: string | null;
          open_time: string | null;
          close_time: string | null;
          open_days: string | null;
          address: string | null;
          image_path: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          category_id: number;
          name: string;
          email?: string | null;
          phone?: string | null;
          url?: string | null;
          open_time?: string | null;
          close_time?: string | null;
          open_days?: string | null;
          address?: string | null;
          image_path?: string | null;
          is_active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["restaurants"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "restaurants_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      dishes: {
        Row: {
          id: number;
          restaurant_id: number;
          title: string;
          description: string | null;
          price_cents: number;
          image_path: string | null;
          is_available: boolean;
          created_at: string;
        };
        Insert: {
          restaurant_id: number;
          title: string;
          description?: string | null;
          price_cents: number;
          image_path?: string | null;
          is_available?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["dishes"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "dishes_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          id: number;
          user_id: string;
          status: OrderStatus;
          payment_method: PaymentMethod;
          payment_status: PaymentStatus;
          subtotal_cents: number;
          delivery_address: string;
          stripe_session_id: string | null;
          created_at: string;
        };
        Insert: never; // use the place_order RPC
        Update: {
          status?: OrderStatus;
          payment_status?: PaymentStatus;
          stripe_session_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          id: number;
          order_id: number;
          dish_id: number | null;
          title_snapshot: string;
          unit_price_cents: number;
          quantity: number;
        };
        Insert: never; // created by place_order
        Update: { quantity?: number };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_dish_id_fkey";
            columns: ["dish_id"];
            isOneToOne: false;
            referencedRelation: "dishes";
            referencedColumns: ["id"];
          },
        ];
      };
      order_status_history: {
        Row: {
          id: number;
          order_id: number;
          status: OrderStatus;
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: { order_id: number; status: OrderStatus; note?: string | null; created_by?: string | null };
        Update: never;
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_status_history_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      place_order: {
        Args: {
          p_items: Json; // [{ dish_id: number, quantity: number }]
          p_delivery_address: string;
          p_payment_method?: PaymentMethod;
        };
        Returns: number;
      };
      cancel_order: { Args: { p_order_id: number }; Returns: undefined };
      set_order_status: {
        Args: { p_order_id: number; p_status: OrderStatus; p_note?: string | null };
        Returns: undefined;
      };
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      // service role only
      mark_order_paid: {
        Args: { p_order_id: number; p_session_id: string; p_amount_cents: number };
        Returns: string;
      };
      mark_order_refunded: { Args: { p_order_id: number; p_note?: string | null }; Returns: undefined };
    };
    Enums: {
      user_role: UserRole;
      order_status: OrderStatus;
      payment_method: PaymentMethod;
      payment_status: PaymentStatus;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];
