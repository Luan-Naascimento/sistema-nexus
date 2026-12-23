import { Eye, EyeOff, Lock } from 'lucide-react';
import { type FocusEvent, type KeyboardEvent, useState } from 'react';
import { TextField, type TextFieldProps } from './text-field.tsx';

export type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'leading' | 'trailing'>;

/** Campo de senha com "mostrar/ocultar" e aviso de Caps Lock ligado. */
export function PasswordField({
  hint,
  error,
  onKeyDown,
  onKeyUp,
  onBlur,
  autoComplete = 'current-password',
  ...props
}: PasswordFieldProps) {
  const [visivel, setVisivel] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  const conferirCapsLock = (event: KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(event.getModifierState('CapsLock'));
  };

  return (
    <TextField
      {...props}
      type={visivel ? 'text' : 'password'}
      autoComplete={autoComplete}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      error={error}
      hint={capsLock && !error ? 'Caps Lock está ligado.' : hint}
      leading={<Lock className="size-[18px]" />}
      trailing={
        <button
          type="button"
          aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={visivel}
          onClick={() => setVisivel((v) => !v)}
          className="grid size-9 place-items-center rounded-md text-muted outline-none hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/16"
        >
          {visivel ? (
            <EyeOff aria-hidden className="size-[18px]" />
          ) : (
            <Eye aria-hidden className="size-[18px]" />
          )}
        </button>
      }
      onKeyDown={(event) => {
        conferirCapsLock(event);
        onKeyDown?.(event);
      }}
      onKeyUp={(event) => {
        conferirCapsLock(event);
        onKeyUp?.(event);
      }}
      onBlur={(event: FocusEvent<HTMLInputElement>) => {
        setCapsLock(false);
        onBlur?.(event);
      }}
    />
  );
}
