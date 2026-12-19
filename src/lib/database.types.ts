/**
 * Types du schéma Supabase, écrits à la main d'après supabase/migrations.
 * À régénérer une fois le projet créé : npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts
 */
export type Diet = 'vegan' | 'vegetarien' | 'flexitarien';
export type RecipeSource = 'catalogue' | 'web' | 'tiktok' | 'manuel';
export type ScanVerdict = 'vegan' | 'vegetarien' | 'non_vegan' | 'inconnu';
export type ImportStatus = 'en_attente' | 'en_cours' | 'termine' | 'erreur';

type Table<Row, Insert = Partial<Row>> = { Row: Row; Insert: Insert; Update: Partial<Row>; Relationships: [] };

export type Profile = {
  id: string;
  first_name: string | null;
  diet: Diet;
  allergies: string[];
  budget_per_meal: number | null;
  household_size: number;
  premium: boolean;
  newsletter_email: string | null;
  newsletter_consent: boolean;
  newsletter_consent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Recipe = {
  id: string;
  title: string;
  photo_url: string | null;
  total_minutes: number | null;
  servings: number;
  price_per_serving: number | null;
  protein_g: number | null;
  tags: string[];
  source: RecipeSource;
  source_url: string | null;
  creator: string | null;
  owner_id: string | null;
  created_at: string;
};

export type RecipeIngredient = {
  id: string; recipe_id: string; position: number; quantity: number | null; unit: string | null; name: string; aisle: string | null; vegan_ok: boolean;
};
export type RecipeStep = { id: string; recipe_id: string; position: number; body: string; timer_seconds: number | null };
export type SavedRecipe = { user_id: string; recipe_id: string; folder: string | null; saved_at: string };
export type MealPlan = { id: string; user_id: string; week_start: string; day: number; recipe_id: string; servings: number };
export type ShoppingItem = {
  id: string; user_id: string; week_start: string; name: string; quantity: string | null; aisle: string | null; checked: boolean; recipe_ids: string[];
};
export type Scan = { id: string; user_id: string; ean: string; product_name: string | null; verdict: ScanVerdict; scanned_at: string };
export type Import = { id: string; user_id: string; url: string; status: ImportStatus; error: string | null; recipe_id: string | null; created_at: string };

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile>;
      recipes: Table<Recipe, Partial<Recipe> & { title: string }>;
      recipe_ingredients: Table<RecipeIngredient, Partial<RecipeIngredient> & { recipe_id: string; position: number; name: string }>;
      recipe_steps: Table<RecipeStep, Partial<RecipeStep> & { recipe_id: string; position: number; body: string }>;
      saved_recipes: Table<SavedRecipe, Partial<SavedRecipe> & { user_id: string; recipe_id: string }>;
      meal_plans: Table<MealPlan, Partial<MealPlan> & { user_id: string; week_start: string; day: number; recipe_id: string }>;
      shopping_items: Table<ShoppingItem, Partial<ShoppingItem> & { user_id: string; week_start: string; name: string }>;
      scans: Table<Scan, Partial<Scan> & { user_id: string; ean: string }>;
      imports: Table<Import, Partial<Import> & { user_id: string; url: string }>;
    };
    Views: { [_ in never]: never };
    Functions: {
      quota_status: { Args: Record<string, never>; Returns: { scans_today: number; imports_month: number; premium: boolean }[] };
    };
    Enums: { diet: Diet; recipe_source: RecipeSource; scan_verdict: ScanVerdict; import_status: ImportStatus };
    CompositeTypes: { [_ in never]: never };
  };
};
