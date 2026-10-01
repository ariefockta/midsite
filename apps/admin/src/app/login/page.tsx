import { loginAction } from "./actions";
import LoginForm from "./form";

interface Props {
  searchParams: Promise<{ mode?: string; plan?: string; template?: string }>;
}

export default async function LoginPage({ searchParams }: Props) {
  const sp = await searchParams;
  const defaultMode = sp.mode === "signup" ? "signup" : "login";
  const defaultPlan = sp.plan === "pro" || sp.plan === "business" || sp.plan === "starter" ? sp.plan : "starter";
  const defaultTemplate = typeof sp.template === "string" && sp.template ? sp.template : "lentera";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-surface to-surface-container-low px-margin-mobile">
      <div className="w-full max-w-md bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card p-8">
        <div className="text-center mb-8">
          <img src="/images/logo.png" alt="Midsite" className="h-9 mx-auto mix-blend-multiply" />
          <p className="text-body-md text-on-surface-variant mt-2">
            {defaultMode === "signup" ? "Daftar untuk membuat toko online" : "Masuk ke dashboard merchant"}
          </p>
        </div>
        <LoginForm action={loginAction} defaultMode={defaultMode} defaultPlan={defaultPlan} defaultTemplate={defaultTemplate} />
        <div className="my-5 flex items-center gap-3 text-label-sm text-on-surface-variant"><span className="h-px flex-1 bg-outline-variant" />atau<span className="h-px flex-1 bg-outline-variant" /></div>
        <a href="/api/auth/google" className="flex w-full items-center justify-center gap-3 rounded-full border border-outline-variant px-5 py-3 font-semibold text-on-surface hover:bg-surface-container">
          <span className="text-lg font-bold text-primary">G</span> Lanjutkan dengan Google
        </a>
      </div>
    </div>
  );
}



