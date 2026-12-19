import type { ReactNode, Ref } from "react";
import type { RecipeFields } from "@/recipes.ts";
import SubmitButton from "@/components/SubmitButton/SubmitButton.tsx";
import recipeFormCss from "./RecipeForm.css?url";

interface RecipeFormProps {
  ref?: Ref<HTMLFormElement>;
  defaults?: RecipeFields | null;
  imageUrl?: string | null;
  onSave: (fields: RecipeFields) => Promise<void>;
  cancel: ReactNode;
}

export default function RecipeForm({ ref, defaults, imageUrl, onSave, cancel }: RecipeFormProps) {
  return (
    <form
      ref={ref}
      action={async (form) => {
        const field = (name: string) => {
          const value = form.get(name);
          return typeof value === "string" ? value : "";
        };
        await onSave({
          name: field("name"),
          description: field("description"),
          ingredients: field("ingredients"),
          instructions: field("instructions"),
        });
      }}
      className="recipe-form"
    >
      <link rel="stylesheet" href={recipeFormCss} precedence="default" />
      <label>
        Name
        <input
          name="name"
          required
          pattern=".*\S.*"
          title="Name can't be blank"
          defaultValue={defaults?.name}
        />
      </label>
      <label>
        Description
        <textarea name="description" rows={3} defaultValue={defaults?.description} />
      </label>
      {imageUrl && <img src={imageUrl} alt="" className="recipe-preview-image" />}
      <label>
        Ingredients
        <textarea
          name="ingredients"
          rows={8}
          placeholder="One per line"
          defaultValue={defaults?.ingredients}
        />
      </label>
      <label>
        Instructions
        <textarea
          name="instructions"
          rows={8}
          placeholder="One per line"
          defaultValue={defaults?.instructions}
        />
      </label>
      <div className="recipe-form-actions">
        <SubmitButton className="btn-primary">Save</SubmitButton>
        {cancel}
      </div>
    </form>
  );
}
