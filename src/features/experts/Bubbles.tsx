export function Said({ text }: { text: string }) {
  return <p className="m-0 self-end rounded-2xl bg-accent px-4 py-3">{text}</p>;
}

export function Replied({ text }: { text: string }) {
  return (
    <p className="m-0 self-start rounded-2xl border bg-card px-4 py-3 whitespace-pre-line">{text}</p>
  );
}
