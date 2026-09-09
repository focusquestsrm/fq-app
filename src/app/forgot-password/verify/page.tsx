import { Suspense } from "react";
import VerifyRecoveryCodeForm from "./VerifyRecoveryCodeForm";

export default function VerifyRecoveryCodePage() {
  return (
    <Suspense fallback={<div className="authwrap"><div className="authcard">Loading…</div></div>}>
      <VerifyRecoveryCodeForm />
    </Suspense>
  );
}
