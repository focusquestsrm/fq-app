"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { useSearchParams } from "next/navigation";
import { requestPasswordReset, signIn, signUp } from "./actions";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn gold" style={{ width: "100%", marginTop: 6 }} disabled={pending}>
      {pending ? "…" : label}
    </button>
  );
}

export default function LoginForm() {
  const params = useSearchParams();
  const initialMode = params.get("mode") === "reset" ? "reset" : "in";
  const [mode, setMode] = useState<"in" | "up" | "reset">(initialMode);
  const actionMap = {
    in: signIn,
    up: signUp,
    reset: requestPasswordReset,
  } as const;
  const [state, action] = useFormState(
    actionMap[mode] as (
      state: { error?: string; success?: string },
      payload: FormData,
    ) => { error?: string; success?: string },
    { error: "", success: "" }
  );

  const msg = params.get("message");
  const err = params.get("error");

  return (
    <div className="authwrap">
      <div className="authcard">
        <div className="logo">FQ</div>
        <h2 style={{ fontSize: 20 }}>
          FocusQuest <span style={{ color: "var(--gold-deep)" }}>Strata</span>
        </h2>
        <p className="muted" style={{ fontSize: 12.5, margin: "4px 0 18px" }}>
          {mode === "in" && "Sign in to your workspace."}
          {mode === "up" && "Create your account. The first account becomes the owner."}
          {mode === "reset" && "Enter your email and we’ll send a 6-digit recovery code."}
        </p>

        {msg === "password_reset_successful" && (
          <div className="callout" style={{ marginBottom: 16, color: "var(--green)" }}>
            Your password was updated successfully. You can now sign in.
          </div>
        )}
        {err === "invalid_or_expired_link" && (
          <div className="err" style={{ marginBottom: 12 }}>That reset link is invalid or expired. Please request a new one.</div>
        )}

        <form action={action} className="form">
          {mode === "up" && (
            <div className="field">
              <label>Full name</label>
              <input name="full_name" placeholder="Jane Doe" required />
            </div>
          )}
          <div className="field">
            <label>Email</label>
            <input name="email" type="email" placeholder="you@org.com" required />
          </div>
          {mode !== "reset" && (
            <div className="field">
              <label>Password</label>
              <input name="password" type="password" placeholder="••••••••" required minLength={6} />
            </div>
          )}
          <Submit label={mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send recovery code"} />
          {(state?.error || state?.success) && (
            <div className={state?.error ? "err" : "callout"} style={{ marginTop: 8 }}>
              {state?.error || state?.success}
            </div>
          )}
        </form>

        <div className="toggle">
          {mode === "in" ? (
            <>
              No account yet? <a onClick={() => setMode("up")}>Create one</a>
              <span style={{ display: "block", marginTop: 8 }}>
                <a onClick={() => setMode("reset")}>Forgot password?</a>
              </span>
            </>
          ) : mode === "up" ? (
            <>Already have an account? <a onClick={() => setMode("in")}>Sign in</a></>
          ) : (
            <>
              Remembered it? <a onClick={() => setMode("in")}>Back to sign in</a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
