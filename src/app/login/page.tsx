import { Suspense } from "react";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="authwrap"><div className="authcard">Loading…</div></div>}>
      <LoginForm />
    </Suspense>
  );
}
