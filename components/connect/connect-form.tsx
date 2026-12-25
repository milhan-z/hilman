"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { sendMessage, type ConnectState } from "@/app/(site)/connect/actions";
import { AUTHOR_TIME_ZONE } from "@/lib/dates";
import { Postmark } from "./postmark";

const day = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: AUTHOR_TIME_ZONE });

/**
 * The form is a postcard to him: what you want to say on the left, who it is
 * from on the right, a stamp in the corner. It asks for the message first,
 * because that is what somebody came to write, and for a name and an address
 * the way a card does, at the end.
 *
 * `picture`: what is on the stamp. `note`: his own few words beside the
 * message. `email`: where to write when sending fails.
 */
export function ConnectForm({ picture, note, email }: { picture?: ReactNode; note?: string; email?: string }) {
  const [card, setCard] = useState(0);
  return <Card key={card} fresh={card > 0} onAnother={() => setCard((value) => value + 1)} picture={picture} note={note} email={email} />;
}

function Card({ fresh, onAnother, picture, note, email }: { fresh: boolean; onAnother: () => void; picture?: ReactNode; note?: string; email?: string }) {
  const [state, action, pending] = useActionState(sendMessage, initialState);
  const sent = state.status === "success";
  const locked = pending || sent;
  const first = useRef<HTMLTextAreaElement>(null);
  const submitting = useRef(false);
  // React 19 resets uncontrolled action forms after resolution, including an
  // error result. Keep the visitor's note intact so a failed send is retryable.
  const [fields, setFields] = useState({ name: "", email: "", body: "" });
  const field = (key: keyof typeof fields) => ({
    id: key,
    name: key,
    value: fields[key],
    onChange: (event: { target: { value: string } }) => setFields((value) => ({ ...value, [key]: event.target.value })),
    readOnly: locked,
    required: true,
  });

  useEffect(() => {
    // Only an explicit "Write another one" starts a fresh card and moves focus.
    if (fresh) first.current?.focus();
  }, [fresh]);

  useEffect(() => {
    if (!pending) submitting.current = false;
  }, [pending, state]);

  return (
    <form
      action={action}
      onSubmit={(event) => {
        // Block repeated submits even before React renders the pending state.
        if (locked || submitting.current) event.preventDefault();
        else submitting.current = true;
      }}
      // Paper is light in both themes, and so is everything written on it.
      data-theme="light"
      data-sent={sent || undefined}
      className="postcard"
    >
      {/* honeypot — humans never see or fill this */}
      <div aria-hidden="true" className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden">
        <label>
          Leave this field empty
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="postcard-to">
        <p>
          <span className="font-hand text-xl leading-none text-soft">to</span>
          <strong>Hilman</strong>
          Surabaya, Indonesia
        </p>
        <span aria-hidden className="postage">
          <span className="postage-picture">{picture}</span>
          <Postmark day={sent ? day.format(new Date()) : ""} />
        </span>
      </div>

      <div className="postcard-message">
        <label htmlFor="body" className="postcard-label">Your message</label>
        <textarea ref={first} {...field("body")} rows={6} maxLength={5000} aria-describedby={note ? "body-note" : undefined} className="postcard-field ruled" />
        {note && <p id="body-note" className="mt-2 font-hand text-xl leading-tight text-soft">{note}</p>}
      </div>

      <div className="postcard-sign">
        <div>
          <label htmlFor="name" className="postcard-label">Your name</label>
          <input {...field("name")} maxLength={120} autoComplete="name" className="postcard-field" />
        </div>
        <div>
          <label htmlFor="email" className="postcard-label">Your email</label>
          <input {...field("email")} type="email" maxLength={200} autoComplete="email" className="postcard-field" />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <button
              type={sent ? "button" : "submit"}
              // aria-disabled keeps keyboard focus on the same button as its
              // label changes. The form also guards Enter/repeated submissions.
              aria-disabled={locked}
              aria-describedby="connect-feedback"
              onClick={(event) => { if (locked) event.preventDefault(); }}
              data-state={pending ? "sending" : sent ? "sent" : "idle"}
              className="connect-send"
            >
              <span>{pending ? "Sending…" : sent ? "Sent. Thank you!" : "Send it over"}</span>
              <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                {sent ? (
                  <path className="connect-send-check" pathLength="1" d="m5 12 4 4L19 6" />
                ) : (
                  <g className="connect-send-plane">
                    <path d="m21 3-7 18-4-7-7-4 18-7Z" />
                    <path d="m10 14 5-5" />
                  </g>
                )}
              </svg>
            </button>
            {sent && (
              <button type="button" onClick={onAnother} className="min-h-[44px] text-sm font-medium underline decoration-line-strong decoration-2 underline-offset-4">
                Write another one
              </button>
            )}
          </div>
          <p id="connect-feedback" role="status" aria-atomic="true" className="mt-3 text-sm leading-relaxed text-soft">
            {pending ? "On its way…" : sent ? "It’s on my desk now. I’ll get back to you soon." : state.status === "error" ? "Your message is still here. You can try again." : "It lands on my desk, and I’ll answer to your email."}
          </p>
          {state.status === "error" && !pending && (
            <p role="alert" className="mt-2 text-sm font-medium text-red">
              {state.message ?? "Something went sideways. Mind trying again?"}
              {email && <> Or write to <a href={`mailto:${email}`} className="underline underline-offset-2">{email}</a>.</>}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}

const initialState: ConnectState = { status: "idle" };
