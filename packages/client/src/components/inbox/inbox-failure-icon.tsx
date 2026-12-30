import { IconAlertTriangle, IconCloudOff } from "@tabler/icons-react";

export function InboxFailureIcon({ isUnreachable }: { isUnreachable: boolean }) {
  const Icon = isUnreachable ? IconCloudOff : IconAlertTriangle;
  return <Icon aria-hidden />;
}
