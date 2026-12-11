"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { sendSignInCode, signIn, verifySignInCode } from "./actions";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn gold" style={{ width: "100%", marginTop: 6 }} disabled={pending}>
      {pending ? "…" : label}
    </button>
  );
}

export default function LoginForm() {
  const [authMode, setAuthMode] = useState<"password" | "otp">("password");
  const [otpStage, setOtpStage] = useState<"email" | "code">("email");
  const [emailValue, setEmailValue] = useState("");

  const [passwordState, passwordAction] = useFormState(signIn, { error: "", success: "" });
  const [sendState, sendAction] = useFormState(sendSignInCode, { error: "", success: "", email: "" });
  const [verifyState, verifyAction] = useFormState(verifySignInCode, { error: "", success: "" });

  const activeEmail = emailValue || sendState.email || "";

  return (
    <div className="authwrap">
      <div className="authcard">
        <div className="logo">FQ</div>
        <h2 style={{ fontSize: 20 }}>
          FocusQuest <span style={{ color: "var(--gold-deep)" }}>Strata</span>
        </h2>

        <div className="toggle" style={{ marginBottom: 16 }}>
          <button type="button" className={authMode === "password" ? "btn gold" : "btn ghost"} style={{ width: "48%", marginRight: 8 }} onClick={() => setAuthMode("password")}>
            Sign in with password
          </button>
          <button type="button" className={authMode === "otp" ? "btn gold" : "btn ghost"} style={{ width: "48%" }} onClick={() => setAuthMode("otp")}>
            Sign in with email code
          </button>
        </div>

        {authMode === "password" ? (
          <>
            <p className="muted" style={{ fontSize: 12.5, margin: "4px 0 18px" }}>
              Sign in with your Strata email and password.
            </p>

            <form action={passwordAction} className="form">
              <div className="field">
                <label>Email</label>
                <input name="email" type="email" placeholder="you@org.com" required defaultValue={activeEmail} />
              </div>
              <div className="field">
                <label>Password</label>
                <input name="password" type="password" placeholder="••••••••" required minLength={6} />
              </div>
              <Submit label="Sign in" />
              {(passwordState?.error || passwordState?.success) && (
                <div className={passwordState?.error ? "err" : "callout"} style={{ marginTop: 8 }}>
                  {passwordState?.error || passwordState?.success}
                </div>
              )}
            </form>
          </>
        ) : (
          <>
            {otpStage === "email" ? (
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
                      <button type="button" className="btn ghost" style={{ width: "100%" }} onClick={() => setOtpStage("code")}>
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
                  <button type="button" className="btn ghost" style={{ width: "100%" }} onClick={() => setOtpStage("email")}>
                    Use a different email
                  </button>
                  <span style={{ display: "block", marginTop: 8 }}>
                    <button type="button" className="btn ghost" style={{ width: "100%" }} onClick={() => setOtpStage("email")}>Send another code</button>
                  </span>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
