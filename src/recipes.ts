import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { db, query, type Recipe } from "@/db.ts";
import { fetchRecipeData } from "@/extract.ts";
import { sanitizeUrl } from "@/utils.ts";

export const listRecipes = createServerFn()
  .validator((search: string) => search)
  .handler(({ data: search }) =>
    search
      ? query<Pick<Recipe, "id" | "name" | "url" | "image_url">>(
          "SELECT id, name, url, image_url FROM recipes WHERE name LIKE ?1 OR description LIKE ?1 OR ingredients LIKE ?1 OR instructions LIKE ?1 OR adjustments LIKE ?1 ORDER BY pinned_at IS NULL, pinned_at DESC, created_at DESC",
          `%${search}%`,
        )
      : query<Pick<Recipe, "id" | "name" | "url" | "image_url">>(
          "SELECT id, name, url, image_url FROM recipes ORDER BY pinned_at IS NULL, pinned_at DESC, created_at DESC",
        ),
  );

export const getRecipe = createServerFn()
  .validator((id: number) => id)
  .handler(async ({ data: id }) => {
    const [recipe] = await query<Omit<Recipe, "pinned"> & { pinned: number }>(
      "SELECT id, url, name, description, image_url, ingredients, instructions, adjustments, pinned_at IS NOT NULL AS pinned FROM recipes WHERE id = ?",
      id,
    );
    if (!recipe) {
      throw notFound();
    }
    return { ...recipe, pinned: Boolean(recipe.pinned) };
  });

/** The fields a person can type into the recipe form */
export interface RecipeFields {
  name: string;
  description: string;
  ingredients: string;
  instructions: string;
}

export interface RecipeDraft extends RecipeFields {
  url: string;
  imageUrl: string;
}

function normalizeFields(fields: RecipeFields) {
  const name = fields.name.trim();
  if (!name) {
    throw new Error("Recipe name is required");
  }

  /* oxlint-disable typescript/prefer-nullish-coalescing */
  return {
    name,
    description: fields.description.trim() || null,
    ingredients: fields.ingredients.trim() || null,
    instructions: fields.instructions.trim() || null,
  };
  /* oxlint-enable typescript/prefer-nullish-coalescing */
}

async function findRecipeIdByUrl(url: string): Promise<number | null> {
  const existing = await db
    .prepare("SELECT id FROM recipes WHERE url = ?")
    .bind(url)
    .first<{ id: number }>();
  return existing?.id ?? null;
}

async function scrapeDraft(url: string): Promise<RecipeDraft> {
  const { name, description, imageUrl, ingredients, instructions } = await fetchRecipeData(url);
  return {
    url,
    name: name ?? "",
    description: description ?? "",
    imageUrl: imageUrl ?? "",
    ingredients: ingredients.join("\n"),
    instructions: instructions.join("\n"),
  };
}

/**
 * Scrape the recipe at a URL without saving it, or return the id of the recipe already saved with
 * that URL
 */
export const importRecipe = createServerFn({ method: "POST" })
  .validator((url: string) => sanitizeUrl(url))
  .handler(async ({ data: url }): Promise<{ existingId: number } | { draft: RecipeDraft }> => {
    const existingId = await findRecipeIdByUrl(url);
    if (existingId !== null) {
      return { existingId };
    }

    return { draft: await scrapeDraft(url) };
  });

/**
 * Scrape the recipe at a URL without saving it, even if a recipe with that URL is already saved
 */
export const scrapeRecipe = createServerFn({ method: "POST" })
  .validator((url: string) => sanitizeUrl(url))
  .handler(({ data: url }) => scrapeDraft(url));

/**
 * Save a recipe, or find the existing one with the same URL, and return its id
 */
export const createRecipe = createServerFn({ method: "POST" })
  .validator((draft: RecipeDraft) => ({
    ...normalizeFields(draft),
    url: draft.url.trim() ? sanitizeUrl(draft.url.trim()) : null,
    // oxlint-disable-next-line typescript/prefer-nullish-coalescing
    imageUrl: draft.imageUrl.trim() || null,
  }))
  .handler(async ({ data: { url, name, description, imageUrl, ingredients, instructions } }) => {
    const existingId = url === null ? null : await findRecipeIdByUrl(url);
    if (existingId !== null) {
      return existingId;
    }

    const { meta } = await db
      .prepare(
        "INSERT INTO recipes (url, name, description, image_url, ingredients, instructions) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .bind(url, name, description, imageUrl, ingredients, instructions)
      .run();
    return meta.last_row_id;
  });

export const updateRecipe = createServerFn({ method: "POST" })
  .validator((input: { id: number; fields: RecipeFields; imageUrl: string }) => ({
    id: input.id,
    ...normalizeFields(input.fields),
    // oxlint-disable-next-line typescript/prefer-nullish-coalescing
    imageUrl: input.imageUrl.trim() || null,
  }))
  .handler(async ({ data: { id, name, description, imageUrl, ingredients, instructions } }) => {
    await db
      .prepare(
        "UPDATE recipes SET name = ?, description = ?, image_url = ?, ingredients = ?, instructions = ? WHERE id = ?",
      )
      .bind(name, description, imageUrl, ingredients, instructions, id)
      .run();
  });

export const togglePin = createServerFn({ method: "POST" })
  .validator((id: number) => id)
  .handler(async ({ data: id }) => {
    await db
      .prepare(
        "UPDATE recipes SET pinned_at = CASE WHEN pinned_at IS NULL THEN CURRENT_TIMESTAMP ELSE NULL END WHERE id = ?",
      )
      .bind(id)
      .run();
  });

export const saveAdjustments = createServerFn({ method: "POST" })
  .validator((input: { id: number; adjustments: string }) => input)
  .handler(async ({ data: { id, adjustments } }) => {
    await db.prepare("UPDATE recipes SET adjustments = ? WHERE id = ?").bind(adjustments, id).run();
  });

export const deleteRecipe = createServerFn({ method: "POST" })
  .validator((id: number) => id)
  .handler(async ({ data: id }) => {
    await db.prepare("DELETE FROM recipes WHERE id = ?").bind(id).run();
  });
