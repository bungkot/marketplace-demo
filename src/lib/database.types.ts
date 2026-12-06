export type ListingStatus = "draft" | "active" | "sold";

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
    Functions: Empty;
    Enums: Empty;
    CompositeTypes: Empty;
  };
};
