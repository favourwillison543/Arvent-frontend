"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import Input, { type InputProps } from "./Input";

/** A password field with a show/hide button. Used on every auth form. */
const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, "type" | "trailing">>(
  function PasswordInput(props, ref) {
    const [visible, setVisible] = useState(false);
    const Glyph = visible ? EyeOff : Eye;

    return (
      <Input
        ref={ref}
        {...props}
        type={visible ? "text" : "password"}
        trailing={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Glyph aria-hidden className="size-4" />
          </button>
        }
      />
    );
  },
);

export default PasswordInput;
