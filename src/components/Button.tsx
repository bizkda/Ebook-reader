import { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'md';
}

export function Button({ size = 'md', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`btn btn--${size} ${className}`}
      {...props}
    />
  );
}
