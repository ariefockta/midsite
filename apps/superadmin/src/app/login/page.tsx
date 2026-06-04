import LoginForm from "./form";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-tertiary text-on-tertiary flex items-center justify-center text-headline-md font-bold shadow-md mx-auto">M</div>
          <h1 className="text-headline-md text-on-surface font-bold mt-4">Super Admin</h1>
          <p className="text-body-md text-on-surface-variant mt-1">Midsite Platform</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
