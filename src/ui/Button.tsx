import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface ButtonStyleProps {
  variant?: ButtonVariant;
  /** Stretches to the width of the container. */
  block?: boolean;
}

const classes = ({ variant = 'primary', block }: ButtonStyleProps, extra?: string) =>
  ['button', `button--${variant}`, block && 'button--block', extra].filter(Boolean).join(' ');

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyleProps;

/** A button with a 48px minimum target. `type` defaults to `button`. */
export function Button({ variant, block, className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={classes({ variant, block }, className)} {...props} />;
}

export type ButtonLinkProps = LinkProps & ButtonStyleProps;

/** A router link that looks like a button, for navigation. */
export function ButtonLink({ variant, block, className, ...props }: ButtonLinkProps) {
  return <Link className={classes({ variant, block }, className)} {...props} />;
}
