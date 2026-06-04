import { loginAction } from "./actions";
import LoginForm from "./form";

interface Props {
  searchParams: Promise<{ mode?: string }>;
}

export default async function LoginPage({ searchParams }: Props) {
  const sp = await searchParams;
  const defaultMode = sp.mode === "signup" ? "signup" : "login";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-surface to-surface-container-low px-margin-mobile">
      <div className="w-full max-w-md bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card p-8">
        <div className="text-center mb-8">
          <h1 className="text-headline-md text-primary font-bold">Midsite</h1>
          <p className="text-body-md text-on-surface-variant mt-2">
            {defaultMode === "signup" ? "Daftar untuk membuat toko online" : "Masuk ke dashboard merchant"}
          </p>
        </div>
        <LoginForm action={loginAction} defaultMode={defaultMode} />
      </div>
    </div>
  );
}
