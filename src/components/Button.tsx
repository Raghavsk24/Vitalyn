import type { ComponentProps } from 'react';
import { Link, type LinkProps } from 'react-router';
import { Button as BaseButton, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

const VARIANT = {
  primary: 'default',
  secondary: 'outline',
  danger: 'destructive',
} as const;

interface ButtonStyleProps {
  variant?: ButtonVariant;
  /** Stretches to the width of the container. */
  block?: boolean;
}

/**
 * Long labels wrap, so nothing scrolls sideways on a narrow screen. The
 * `button--*` name has no style of its own; it identifies the variant.
 */
const classes = ({ variant = 'primary', block }: ButtonStyleProps, className?: string) =>
  cn(
    `button--${variant}`,
    'h-auto min-h-(--target) py-2 text-center whitespace-normal',
    block && 'w-full',
    className,
  );

export type ButtonProps = Omit<ComponentProps<'button'>, 'ref'> & ButtonStyleProps;

/** The app's button. `type` defaults to `button`. */
export function Button({
  variant = 'primary',
  block,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <BaseButton
      type={type}
      variant={VARIANT[variant]}
      className={classes({ variant, block }, className)}
      {...props}
    />
  );
}

export type ButtonLinkProps = LinkProps & ButtonStyleProps;

/** A router link that looks like a button, for navigation. */
export function ButtonLink({ variant = 'primary', block, className, ...props }: ButtonLinkProps) {
  return (
    <Link
      className={cn(
        buttonVariants({ variant: VARIANT[variant] }),
        classes({ variant, block }, className),
      )}
      {...props}
    />
  );
}
