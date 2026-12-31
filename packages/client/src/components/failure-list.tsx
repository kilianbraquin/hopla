import { cn } from "cn";

export function FailureList({ labels, className }: { labels: string[]; className?: string }) {
  return (
    <ul className={cn("flex flex-col gap-2", className)}>
      {labels.map((label) => (
        <li key={label}>{label}</li>
      ))}
    </ul>
  );
}
