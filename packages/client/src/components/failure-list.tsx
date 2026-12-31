export function FailureList({ labels }: { labels: string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {labels.map((label) => (
        <li key={label}>{label}</li>
      ))}
    </ul>
  );
}
