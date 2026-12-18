import { useNavigate } from "react-router";
import { SingleFieldDialog } from "@/components/single-field-dialog";
import { useSidebar } from "@/components/ui/sidebar";
import { createProject } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export function NewProjectDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { setOpenMobile } = useSidebar();

  async function createProjectAndShowItsPage(name: string) {
    const createdProjectId = await createProject(name);
    setOpenMobile(false);
    await navigate(`/projects/${createdProjectId}`);
  }

  return (
    <SingleFieldDialog
      open={open}
      onOpenChange={onOpenChange}
      heading={m.project_create()}
      fieldLabel={m.project_name()}
      placeholder={m.project_name()}
      submitLabel={m.action_create()}
      isValid={(name) => name !== ""}
      save={createProjectAndShowItsPage}
      describeFailure={() => m.project_create_failed()}
    />
  );
}
