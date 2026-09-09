"use client";

import { useFormState, useFormStatus } from "react-dom";
import { updatePassword } from "./actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button className="btn gold" style={{ width: "100%", marginTop: 6 }} disabled={pending}>
      {pending ? "Updating…" : "Save new password"}
    </button>
  );
}

export default function ResetPasswordPage() {
  const [state, action] = useFormState(updatePassword, { error: "" } as { error: string });

  return (
    <div className="authwrap">
      <div className="authcard">
        <div className="logo">FQ</div>
        <h2 style={{ fontSize: 20 }}>
          Reset <span style={{ color: "var(--gold-deep)" }}>Password</span>
        </h2>
        <p className="muted" style={{ fontSize: 12.5, margin: "4px 0 18px" }}>
          Choose a new password for your Strata account.
        </p>

        <form action={action} className="form">
          <div className="field">
            <label>New password</label>
            <input name="password" type="password" placeholder="••••••••" required minLength={6} />
          </div>
          <div className="field">
            <label>Confirm password</label>
            <input name="confirm" type="password" placeholder="••••••••" required minLength={6} />
          </div>
          <Submit />
          {state?.error && <div className="err">{state.error}</div>}
        </form>

        <div className="toggle">
          <a href="/login">Back to sign in</a>
        </div>
      </div>
    </div>
  );
}
