import { useId, type ComponentProps, type ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type TextFieldProps = ComponentProps<typeof Input> & {
  label: string;
  hint?: ReactNode;
  error?: string;
};

/** A labelled input with its hint and error tied to it. */
export function TextField({ label, hint, error, ...props }: TextFieldProps) {
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        className="h-12 rounded-xl"
        aria-invalid={error ? true : undefined}
        aria-describedby={described || undefined}
        {...props}
      />
      {hint && (
        <span id={`${id}-hint`} className="text-muted-foreground">
          {hint}
        </span>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

export function FieldError({ id, children }: { id: string; children?: string }) {
  return children ? (
    <span id={id} className="font-medium text-destructive">
      {children}
    </span>
  ) : null;
}

/** The outcome of a failed request, announced when it appears. */
export function FormError({ children }: { children?: ReactNode }) {
  return children ? (
    <p
      role="alert"
      className="m-0 rounded-md border border-destructive bg-danger p-3 text-danger-foreground"
    >
      {children}
    </p>
  ) : null;
}

export function messageOf(error: unknown): string {
  const message = (error as { message?: unknown } | null)?.message;
  return typeof message === 'string' && message ? message : 'Something went wrong. Try again.';
}

/** The look shared by the buttons of these screens: full width and easy to hit. */
export const WIDE_BUTTON = 'h-auto min-h-12 w-full rounded-xl py-2 whitespace-normal';

export const TEXT_LINK = 'inline-flex min-h-12 items-center underline';
