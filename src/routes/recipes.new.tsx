import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { startTransition, useRef, useState } from "react";
import { requestFormReset } from "react-dom";
import RecipeForm from "@/components/RecipeForm/RecipeForm.tsx";
import SubmitButton from "@/components/SubmitButton/SubmitButton.tsx";
import { createRecipe, importRecipe, type RecipeDraft } from "@/recipes.ts";
import newRecipeCss from "./recipes.new.css?url";

export const Route = createFileRoute("/recipes/new")({
  head: () => ({
    meta: [{ title: "Flair | New recipe" }],
    links: [{ rel: "stylesheet", href: newRecipeCss }],
  }),
  component: NewRecipe,
});

function NewRecipe() {
  const navigate = useNavigate();
  const [url, setUrl] = useState("");
  const [draft, setDraft] = useState<RecipeDraft | null>(null);
  const recipeForm = useRef<HTMLFormElement>(null);
  const [existingId, setExistingId] = useState<number | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  return (
    <div className="page page-narrow">
      <h1>New recipe</h1>
      <form
        action={async () => {
          setExistingId(null);
          setImportError(null);
          try {
            const result = await importRecipe({ data: url });
            if ("existingId" in result) {
              setExistingId(result.existingId);
              return;
            }

            startTransition(() => {
              setDraft(result.draft);
              setUrl(result.draft.url);
              if (recipeForm.current) {
                requestFormReset(recipeForm.current);
              }
            });
          } catch (error) {
            setImportError(`Import failed${error instanceof Error ? `: ${error.message}` : ""}`);
          }
        }}
        className="import-form"
      >
        <label htmlFor="recipe-url">URL (optional)</label>
        <div className="import-row">
          <input
            id="recipe-url"
            type="url"
            required
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="Paste a recipe URL to import it..."
          />
          <SubmitButton className="btn-secondary">Import</SubmitButton>
        </div>
        {existingId !== null && (
          <p className="import-message">
            This recipe is already saved.{" "}
            <Link to="/recipes/$id" params={{ id: String(existingId) }}>
              View it
            </Link>
          </p>
        )}
        {importError && <p className="import-message import-error">{importError}</p>}
      </form>
      <RecipeForm
        ref={recipeForm}
        defaults={draft}
        imageUrl={draft?.imageUrl}
        onSave={async (fields) => {
          const id = await createRecipe({
            data: { ...fields, url, imageUrl: draft?.imageUrl ?? "" },
          });
          await navigate({ to: "/recipes/$id", params: { id: String(id) } });
        }}
        cancel={
          <Link to="/" className="btn-secondary">
            Cancel
          </Link>
        }
      />
    </div>
  );
}
