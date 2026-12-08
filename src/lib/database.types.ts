export type ListingStatus = "draft" | "active" | "sold";
export type OrderStatus = "pending" | "paid" | "expired" | "failed" | "refunded";

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type Empty = {
  [_ in never]: never;
};

export type Database = {
  public: {
    Tables: {
      categories: Table<
        { id: string; name: string; created_at: string },
        { id: string; name: string; created_at?: string },
        { id?: string; name?: string; created_at?: string }
      >;
      profiles: Table<
        {
          id: string;
          display_name: string;
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          display_name: string;
          created_at?: string;
          updated_at?: string;
        },
        { display_name?: string; updated_at?: string }
      >;
      listings: Table<
        {
          id: string;
          seller_id: string | null;
          seller_email: string | null;
          category_id: string | null;
          title: string;
          description: string | null;
          price: number;
          location: string;
          status: ListingStatus;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          seller_id: string;
          seller_email?: string | null;
          category_id: string;
          title: string;
          description?: string | null;
          price: number;
          location?: string;
          status?: ListingStatus;
          created_at?: string;
          updated_at?: string;
        },
        {
          category_id?: string;
          title?: string;
          description?: string | null;
          price?: number;
          location?: string;
          status?: ListingStatus;
          updated_at?: string;
        }
      >;
      listing_images: Table<
        {
          id: string;
          listing_id: string;
          object_path: string;
          sort_order: number;
          created_at: string;
        },
        {
          id?: string;
          listing_id: string;
          object_path: string;
          sort_order?: number;
          created_at?: string;
        },
        {
          listing_id?: string;
          object_path?: string;
          sort_order?: number;
        }
      >;
      seller_stripe_accounts: Table<
        {
          seller_email: string;
          stripe_account_id: string;
          details_submitted: boolean;
          charges_enabled: boolean;
          payouts_enabled: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          seller_email: string;
          stripe_account_id: string;
          details_submitted?: boolean;
          charges_enabled?: boolean;
          payouts_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        },
        {
          seller_email?: string;
          stripe_account_id?: string;
          details_submitted?: boolean;
          charges_enabled?: boolean;
          payouts_enabled?: boolean;
          updated_at?: string;
        }
      >;
      orders: Table<
        {
          id: string;
          listing_id: string;
          buyer_email: string | null;
          seller_email: string;
          stripe_checkout_session_id: string;
          stripe_payment_intent_id: string | null;
          amount_cents: number;
          currency: string;
          platform_fee_amount: number;
          status: OrderStatus;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          listing_id: string;
          buyer_email?: string | null;
          seller_email: string;
          stripe_checkout_session_id: string;
          stripe_payment_intent_id?: string | null;
          amount_cents: number;
          currency?: string;
          platform_fee_amount?: number;
          status?: OrderStatus;
          created_at?: string;
          updated_at?: string;
        },
        {
          listing_id?: string;
          buyer_email?: string | null;
          seller_email?: string;
          stripe_checkout_session_id?: string;
          stripe_payment_intent_id?: string | null;
          amount_cents?: number;
          currency?: string;
          platform_fee_amount?: number;
          status?: OrderStatus;
          updated_at?: string;
        }
      >;
      messages: Table<
        {
          id: string;
          listing_id: string | null;
          sender_id: string | null;
          recipient_id: string | null;
          body: string | null;
          read_at: string | null;
          created_at: string;
        },
        {
          id?: string;
          listing_id: string;
          sender_id: string;
          recipient_id: string;
          body: string;
          read_at?: string | null;
          created_at?: string;
        },
        { read_at?: string | null }
      >;
    };
    Views: Empty;
    Functions: {
      complete_marketplace_order: {
        Args: {
          p_checkout_session_id: string;
          p_payment_intent_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: Empty;
    CompositeTypes: Empty;
  };
};
