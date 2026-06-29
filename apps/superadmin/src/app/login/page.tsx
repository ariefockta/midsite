import LoginForm from "./form";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src="/images/logo.png" alt="Midsite" className="h-9 mx-auto mix-blend-multiply" />
          <h1 className="text-headline-md text-on-surface font-bold mt-4">Super Admin</h1>
          <p className="text-body-md text-on-surface-variant mt-1">Midsite Platform</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}



