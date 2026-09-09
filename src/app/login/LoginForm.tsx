"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { sendSignInCode, verifySignInCode } from "./actions";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn gold" style={{ width: "100%", marginTop: 6 }} disabled={pending}>
      {pending ? "…" : label}
    </button>
  );
}

export default function LoginForm() {
  const [stage, setStage] = useState<"email" | "code">("email");
  const [emailValue, setEmailValue] = useState("");
  const [sendState, sendAction] = useFormState(
    sendSignInCode,
    { error: "", success: "", email: "" }
  );
  const [verifyState, verifyAction] = useFormState(
    verifySignInCode,
    { error: "", success: "" }
  );

  const activeEmail = emailValue || sendState.email || "";

  const startOver = () => {
    setStage("email");
    setEmailValue("");
  };

  return (
    <div className="authwrap">
      <div className="authcard">
        <div className="logo">FQ</div>
        <h2 style={{ fontSize: 20 }}>
          FocusQuest <span style={{ color: "var(--gold-deep)" }}>Strata</span>
        </h2>

        {stage === "email" ? (
          <>
            <p className="muted" style={{ fontSize: 12.5, margin: "4px 0 18px" }}>
              Enter your email to receive a secure sign-in code.
            </p>

            <form action={sendAction} className="form">
              <div className="field">
                <label>Email</label>
                <input
                  name="email"
                  type="email"
                  placeholder="you@org.com"
                  required
                  defaultValue={activeEmail}
                  onChange={(event) => setEmailValue(event.target.value)}
                />
              </div>
              <Submit label="Send sign-in code" />
              {(sendState?.error || sendState?.success) && (
                <div className={sendState?.error ? "err" : "callout"} style={{ marginTop: 8 }}>
                  {sendState?.error || sendState?.success}
                </div>
              )}
              {sendState?.success && (
                <div style={{ marginTop: 8 }}>
                  <button type="button" className="btn ghost" style={{ width: "100%" }} onClick={() => setStage("code")}>
                    Enter code
                  </button>
                </div>
              )}
            </form>
          </>
        ) : (
          <>
            <p className="muted" style={{ fontSize: 12.5, margin: "4px 0 18px" }}>
              We sent a sign-in code to your email.
            </p>

            <form action={verifyAction} className="form">
              <input type="hidden" name="email" value={activeEmail} />
              <div className="field">
                <label>Email</label>
                <input value={activeEmail} readOnly style={{ background: "var(--paper)" }} />
              </div>
              <div className="field">
                <label>Sign-in code</label>
                <input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="14926845" required />
              </div>
              <Submit label="Verify code" />
              {(verifyState?.error || verifyState?.success) && (
                <div className={verifyState?.error ? "err" : "callout"} style={{ marginTop: 8 }}>
                  {verifyState?.error || verifyState?.success}
                </div>
              )}
            </form>

            <div className="toggle">
              <button type="button" className="btn ghost" style={{ width: "100%" }} onClick={() => setStage("email")}>
                Use a different email
              </button>
              <span style={{ display: "block", marginTop: 8 }}>
                <button type="button" className="btn ghost" style={{ width: "100%" }} onClick={() => sendAction(new FormData())}>Send another code</button>
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
