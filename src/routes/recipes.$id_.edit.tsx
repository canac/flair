import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useRef, useState, useTransition } from "react";
import { requestFormReset } from "react-dom";
import RecipeForm from "@/components/RecipeForm/RecipeForm.tsx";
import { getRecipe, scrapeRecipe, updateRecipe } from "@/recipes.ts";
import editRecipeCss from "./recipes.$id_.edit.css?url";

export const Route = createFileRoute("/recipes/$id_/edit")({
  loader: ({ params }) => getRecipe({ data: Number(params.id) }),
  gcTime: 0,
  head: ({ loaderData }) => ({
    meta: [{ title: `Flair | Edit ${loaderData?.name}` }],
    links: [{ rel: "stylesheet", href: editRecipeCss }],
  }),
  component: EditRecipe,
});

function EditRecipe() {
  const recipe = Route.useLoaderData();
  const navigate = useNavigate();
  const router = useRouter();
  const params = { id: String(recipe.id) };
  const recipeForm = useRef<HTMLFormElement>(null);
  const [defaults, setDefaults] = useState({
    name: recipe.name ?? "",
    description: recipe.description ?? "",
    imageUrl: recipe.image_url ?? "",
    ingredients: recipe.ingredients ?? "",
    instructions: recipe.instructions ?? "",
  });
  const [refreshing, startRefresh] = useTransition();
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const { url } = recipe;

  return (
    <div className="page page-narrow">
      <div className="edit-toolbar">
        <h1>Edit recipe</h1>
        {url && (
          <button
            type="button"
            className="icon-button"
            aria-label="Refresh from URL"
            title="Refresh from URL"
            disabled={refreshing}
            onClick={() => {
              setRefreshError(null);
              startRefresh(async () => {
                try {
                  const draft = await scrapeRecipe({ data: url });
                  startRefresh(() => {
                    setDefaults(draft);
                    if (recipeForm.current) {
                      requestFormReset(recipeForm.current);
                    }
                  });
                } catch (error) {
                  setRefreshError(
                    `Refresh failed${error instanceof Error ? `: ${error.message}` : ""}`,
                  );
                }
              });
            }}
          >
            <span className={`refresh-icon ${refreshing ? "spinning" : ""}`} />
          </button>
        )}
      </div>
      {refreshError && <p className="refresh-error">{refreshError}</p>}
      <RecipeForm
        ref={recipeForm}
        defaults={defaults}
        imageUrl={defaults.imageUrl}
        onSave={async (fields) => {
          await updateRecipe({ data: { id: recipe.id, fields, imageUrl: defaults.imageUrl } });
          await router.invalidate();
          await navigate({ to: "/recipes/$id", params });
        }}
        cancel={
          <Link to="/recipes/$id" params={params} className="btn-secondary">
            Cancel
          </Link>
        }
      />
    </div>
  );
}
