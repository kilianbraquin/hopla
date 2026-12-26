import { IconEye, IconEyeOff } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { STATUS_LABELS } from "@/lib/task-statuses";

export function TaskBacklogToggle({
  isBacklogListed,
  onToggle,
}: {
  isBacklogListed: boolean;
  onToggle: () => void;
}) {
  const Icon = isBacklogListed ? IconEye : IconEyeOff;
  return (
    <Button
      variant="outline"
      size="sm"
      aria-pressed={isBacklogListed}
      className={isBacklogListed ? undefined : "text-muted-foreground"}
      onClick={onToggle}
    >
      <Icon aria-hidden />
      {STATUS_LABELS.BACKLOG}
    </Button>
  );
}
