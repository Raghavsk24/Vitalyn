import { FileText, Trash2, UploadCloud } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { addDocument, readDocument, removeDocument, useProfile } from './profile';

const sizeLabel = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Upload, download and remove medical documents. Saved as soon as they are added. */
export function Documents({ userId }: { userId: string }) {
  const { documents } = useProfile(userId);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  const attempt = (action: () => Promise<unknown>) => {
    setError('');
    action().catch((failure: unknown) =>
      setError(failure instanceof Error ? failure.message : 'That did not work. Try again.'),
    );
  };
  const add = (list: FileList | null) => {
    const chosen = Array.from(list ?? []);
    attempt(async () => {
      for (const file of chosen) await addDocument(userId, file);
    });
  };
  const download = (id: string, name: string) =>
    attempt(async () => {
      const blob = await readDocument(id);
      if (!blob) throw new Error(`${name} is no longer stored in this browser.`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      URL.revokeObjectURL(url);
    });

  return (
    <div className="flex flex-col gap-4">
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          add(event.dataTransfer.files);
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-green/60 bg-accent/60 px-6 py-10 text-center transition-colors hover:bg-accent has-focus-visible:border-ring',
          over && 'border-primary bg-accent',
        )}
      >
        <UploadCloud aria-hidden="true" className="size-9 text-primary" />
        <span className="font-semibold">Upload medical documents</span>
        <span className="text-sm text-muted-foreground">
          Drop files here or click to choose. Up to 10 MB each, kept in this browser.
        </span>
        <input
          type="file"
          multiple
          aria-label="Upload medical documents"
          className="sr-only"
          onChange={(event) => {
            add(event.target.files);
            event.target.value = '';
          }}
        />
      </label>
      {error && (
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      )}
      {documents.length > 0 && (
        <ul aria-label="Documents" className="m-0 flex list-none flex-col gap-2 p-0">
          {documents.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-2xl border bg-white p-3">
              <FileText aria-hidden="true" className="size-5 shrink-0 text-primary" />
              <button
                type="button"
                onClick={() => download(item.id, item.name)}
                className="min-h-10 min-w-0 flex-1 text-left"
              >
                <span className="block truncate font-medium">{item.name}</span>
                <span className="block text-sm text-muted-foreground">{sizeLabel(item.size)}</span>
              </button>
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                onClick={() => attempt(() => removeDocument(userId, item.id))}
                className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-danger hover:text-danger-foreground"
              >
                <Trash2 aria-hidden="true" className="size-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
