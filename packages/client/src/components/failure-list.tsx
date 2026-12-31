export function FailureList({ labels, className }: { labels: string[]; className?: string }) {
  return (
    <ul className={className}>
      {labels.map((label) => (
        <li key={label}>{label}</li>
      ))}
    </ul>
  );
}
