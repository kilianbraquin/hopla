import { useNavigate } from "react-router";
import { SingleFieldDialog } from "@/components/single-field-dialog";
import { useSidebar } from "@/components/ui/sidebar";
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
  const { setOpenMobile } = useSidebar();

  async function createTagAndShowItsPage(name: string) {
    const createdTagId = await createTag(name);
    setOpenMobile(false);
    await navigate(`/tags/${createdTagId}`);
  }

  return (
    <SingleFieldDialog
      open={open}
      onOpenChange={onOpenChange}
      heading={m.tag_create()}
      fieldLabel={m.tag_name()}
      placeholder={m.tag_name()}
      submitLabel={m.action_create()}
      isValid={(name) => name !== ""}
      save={createTagAndShowItsPage}
      describeFailure={(error) =>
        error instanceof DuplicateTagError ? m.tag_duplicate() : m.tag_create_failed()
      }
    />
  );
}
