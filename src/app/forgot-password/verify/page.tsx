"use client";

import { Suspense } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { useSearchParams } from "next/navigation";
import { verifyRecoveryCode } from "../actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button className="btn gold" style={{ width: "100%", marginTop: 6 }} disabled={pending}>
      {pending ? "Verifying…" : "Verify code"}
    </button>
  );
}

function VerifyRecoveryCodeForm() {
  const params = useSearchParams();
  const email = params.get("email") || "";
  const sentMessage = params.get("message") === "sent";
  const errorMessage = params.get("error");
  const [state, action] = useFormState(verifyRecoveryCode, { error: "", success: "" });

  return (
    <div className="authwrap">
      <div className="authcard">
        <div className="logo">FQ</div>
        <h2 style={{ fontSize: 20 }}>
          Verify <span style={{ color: "var(--gold-deep)" }}>Recovery</span>
        </h2>
        <p className="muted" style={{ fontSize: 12.5, margin: "4px 0 18px" }}>
          Enter the recovery code we sent to your email.
        </p>

        {sentMessage && (
          <div className="callout" style={{ marginBottom: 16 }}>
            We sent a recovery code to your email.
          </div>
        )}
        {errorMessage === "complete_on_device" && (
          <div className="err" style={{ marginBottom: 12 }}>
            Please complete the recovery in the same browser session where you requested the code.
          </div>
        )}

        <form action={action} className="form">
          <div className="field">
            <label>Email</label>
            <input name="email" type="email" defaultValue={email} placeholder="you@org.com" required />
          </div>
          <div className="field">
            <label>Recovery code</label>
            <input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="14926845" required />
          </div>
          <Submit />
          {(state?.error || state?.success) && (
            <div className={state?.error ? "err" : "callout"} style={{ marginTop: 8 }}>
              {state?.error || state?.success}
            </div>
          )}
        </form>

        <div className="toggle">
          <a href="/login">Back to sign in</a>
          <span style={{ display: "block", marginTop: 8 }}>
            <a href="/login?mode=reset">Request a new code</a>
          </span>
        </div>
      </div>
    </div>
  );
}

export default function VerifyRecoveryCodePage() {
  return (
    <Suspense fallback={<div className="authwrap"><div className="authcard">Loading…</div></div>}>
      <VerifyRecoveryCodeForm />
    </Suspense>
  );
}
