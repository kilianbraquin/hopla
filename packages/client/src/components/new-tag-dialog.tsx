import { useNavigate } from "react-router";
import { SingleFieldDialog } from "@/components/single-field-dialog";
import { createTag, DuplicateTagError } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export function NewTagDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();

  return (
    <SingleFieldDialog
      open={open}
      onOpenChange={onOpenChange}
      heading={m.tag_create()}
      fieldLabel={m.tag_name()}
      placeholder={m.tag_name()}
      submitLabel={m.action_create()}
      isValid={(name) => name !== ""}
      save={createTag}
      onSaved={(createdTagId) => navigate(`/tags/${createdTagId}`)}
      describeFailure={(error) =>
        error instanceof DuplicateTagError ? m.tag_duplicate() : m.tag_create_failed()
      }
    />
  );
}
