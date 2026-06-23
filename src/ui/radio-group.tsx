'use client';

import * as React from 'react';
import { cn } from '../lib/utils';

const RadioGroupContext = React.createContext<{
  value?: string;
  onValueChange?: (value: string) => void;
}>({});

export function RadioGroup({
  className,
  value,
  onValueChange,
  children,
}: {
  className?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <RadioGroupContext.Provider value={{ value, onValueChange }}>
      <div className={cn('grid gap-2', className)}>{children}</div>
    </RadioGroupContext.Provider>
  );
}

export function RadioGroupItem({
  value,
  id,
  className,
}: {
  value: string;
  id?: string;
  className?: string;
}) {
  const ctx = React.useContext(RadioGroupContext);
  const checked = ctx.value === value;
  return (
    <input
      type="radio"
      id={id}
      checked={checked}
      onChange={() => ctx.onValueChange?.(value)}
      className={cn('h-4 w-4 accent-primary', className)}
    />
  );
}
