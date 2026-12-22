import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { Check } from 'lucide-react';
import { type ComponentProps, useId } from 'react';
import { cn } from '@/lib/cn';

export interface CheckboxProps extends ComponentProps<typeof CheckboxPrimitive.Root> {
  label: string;
}

export function Checkbox({ label, id, className, ...props }: CheckboxProps) {
  const autoId = useId();
  const checkboxId = id ?? autoId;

  return (
    <div className="flex items-center gap-2.5">
      <CheckboxPrimitive.Root
        id={checkboxId}
        className={cn(
          'flex size-5 shrink-0 items-center justify-center rounded-[6px] border border-line-strong bg-white',
          'outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/16',
          'focus-visible:border-brand data-[state=checked]:border-brand data-[state=checked]:bg-brand',
          'disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator>
          <Check aria-hidden className="size-3.5 text-white" strokeWidth={3} />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <label htmlFor={checkboxId} className="cursor-pointer text-[14px] text-muted select-none">
        {label}
      </label>
    </div>
  );
}
