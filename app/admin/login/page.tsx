"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { signIn, signInWithPin, type ActionState } from "../actions";

const initialState: ActionState = { status: "idle" };
const PIN_LENGTH = 6;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

const fieldCls =
  "w-full rounded-md border border-line-strong bg-raise px-3.5 py-2.5 outline-none transition-colors focus:border-pen focus:ring-1 focus:ring-pen";

function SubmitButton({ label, busy }: { label: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-md bg-hl px-5 py-3 text-sm font-medium text-hl-ink shadow-card transition-all hover:brightness-95 active:translate-y-px disabled:opacity-50"
    >
      {pending ? busy : label}
    </button>
  );
}

function PinForm({ onUseEmail }: { onUseEmail: () => void }) {
  const [state, action, pending] = useActionState(signInWithPin, initialState);
  const [pin, setPin] = useState("");
  // The keypad below is the phone's keyboard. Letting the system's come up as
  // well covered the keypad with a second one.
  const [touch, setTouch] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    setTouch(coarse);
    if (!coarse) field.current?.focus();
  }, []);

  // The sixth digit is the answer; there is nothing left to decide.
  useEffect(() => {
    if (pin.length === PIN_LENGTH) formRef.current?.requestSubmit();
  }, [pin]);

  // A wrong one is cleared, ready to be typed again.
  useEffect(() => {
    if (state.status === "error") setPin("");
  }, [state]);

  const press = (key: string) =>
    setPin((current) =>
      key === "⌫" ? current.slice(0, -1) : (current + key).slice(0, PIN_LENGTH)
    );

  return (
    <form ref={formRef} action={action} className="mt-7">
      <label htmlFor="pin" className="mb-2 block text-center text-sm text-soft">
        Your PIN
      </label>
      {/* The dots are the field: the input lies over them, unseen, so typing,
          pasting and a screen reader all still work. */}
      <div className="relative mx-auto flex w-fit justify-center gap-4 rounded-md px-5 py-4 focus-within:outline focus-within:outline-2 focus-within:outline-pen">
        {Array.from({ length: PIN_LENGTH }, (_, index) => (
          <span
            key={index}
            aria-hidden
            className={`h-3.5 w-3.5 rounded-full border transition-colors ${index < pin.length ? "border-hl bg-hl" : "border-line-strong"}`}
          />
        ))}
        <input
          ref={field}
          id="pin"
          name="pin"
          type="password"
          inputMode={touch ? "none" : "numeric"}
          autoComplete="off"
          pattern={`\\d{${PIN_LENGTH}}`}
          maxLength={PIN_LENGTH}
          required
          readOnly={pending}
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, PIN_LENGTH))}
          aria-describedby={state.status === "error" ? "pin-error" : undefined}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      {/* A keypad for thumbs. Everything here is also reachable by typing. */}
      <div className="mt-5 grid grid-cols-3 gap-2">
        {KEYS.map((key, index) =>
          key === "" ? (
            <span key={index} />
          ) : (
            <button
              key={index}
              type="button"
              onClick={() => press(key)}
              disabled={pending}
              tabIndex={-1}
              aria-label={key === "⌫" ? "Delete last digit" : `Digit ${key}`}
              className="min-h-14 touch-manipulation rounded-md border border-line bg-raise text-xl text-ink transition-colors hover:border-pen active:bg-card-hover disabled:opacity-50"
            >
              {key}
            </button>
          )
        )}
      </div>

      {state.status === "error" && (
        <p id="pin-error" role="alert" className="mt-5 rounded border border-red bg-red-soft px-3 py-2 text-sm text-red">
          {state.message}
        </p>
      )}

      <div className="mt-5">
        <SubmitButton label="Enter the studio →" busy="Unlocking…" />
      </div>
      <button
        type="button"
        onClick={onUseEmail}
        className="mt-2 min-h-12 w-full text-center text-sm text-soft underline-offset-4 transition-colors hover:text-pen hover:underline"
      >
        Sign in with email instead
      </button>
    </form>
  );
}

function EmailForm({ onUsePin }: { onUsePin: () => void }) {
  const [state, action] = useActionState(signIn, initialState);

  return (
    <form action={action} className="mt-7 space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Email</span>
        <input name="email" type="email" required autoComplete="email" className={fieldCls} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Password</span>
        <input name="password" type="password" required autoComplete="current-password" className={fieldCls} />
      </label>
      {state.status === "error" && (
        <p role="alert" className="rounded border border-red bg-red-soft px-3 py-2 text-sm text-red">
          {state.message}
        </p>
      )}
      <SubmitButton label="Enter the studio →" busy="Unlocking…" />
      <button
        type="button"
        onClick={onUsePin}
        className="min-h-12 w-full text-center text-sm text-soft underline-offset-4 transition-colors hover:text-pen hover:underline"
      >
        Use the PIN instead
      </button>
    </form>
  );
}

export default function LoginPage() {
  const [mode, setMode] = useState<"pin" | "email">("pin");

  return (
    <main className="dotgrid flex min-h-[100dvh] items-center justify-center px-5 py-8">
      <div className="w-full max-w-sm rounded-md border border-line-strong bg-surface p-8 shadow-lift">
        <p className="font-hand text-xl text-faint">staff entrance</p>
        <h1 className="mt-1 flex items-baseline gap-1 font-display text-2xl font-bold">
          <span>
            Hilman
            <span className="text-pen">.</span>
          </span>
          <span className="font-hand text-xl font-normal text-faint">studio</span>
        </h1>
        {mode === "pin" ? (
          <PinForm onUseEmail={() => setMode("email")} />
        ) : (
          <EmailForm onUsePin={() => setMode("pin")} />
        )}
      </div>
    </main>
  );
}
