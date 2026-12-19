import { createFileRoute, Link, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import RecipeForm from "@/components/RecipeForm/RecipeForm.tsx";
import { getRecipe, updateRecipe } from "@/recipes.ts";

export const Route = createFileRoute("/recipes/$id_/edit")({
  loader: async ({ params }) => {
    const recipe = await getRecipe({ data: Number(params.id) });
    if (recipe.url) {
      throw redirect({ to: "/recipes/$id", params: { id: params.id } });
    }
    return recipe;
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `Flair | Edit ${loaderData?.name}` }],
  }),
  component: EditRecipe,
});

function EditRecipe() {
  const recipe = Route.useLoaderData();
  const navigate = useNavigate();
  const router = useRouter();
  const params = { id: String(recipe.id) };

  return (
    <div className="page page-narrow">
      <h1>Edit recipe</h1>
      <RecipeForm
        defaults={{
          name: recipe.name ?? "",
          description: recipe.description ?? "",
          ingredients: recipe.ingredients ?? "",
          instructions: recipe.instructions ?? "",
        }}
        imageUrl={recipe.image_url}
        onSave={async (fields) => {
          await updateRecipe({ data: { id: recipe.id, fields } });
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
