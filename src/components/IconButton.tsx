import { ButtonHTMLAttributes } from 'react';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  size?: 'sm' | 'md';
  variant?: 'surface' | 'reader';
}

export function IconButton({
  size = 'md',
  variant = 'surface',
  className = '',
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={`icon-button icon-button--${variant} icon-button--${size} ${className}`}
      {...props}
    />
  );
}
