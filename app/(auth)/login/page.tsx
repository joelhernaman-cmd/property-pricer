import { redirectAuthenticatedUser } from "@/features/auth/auth-guards";
import { sanitizeRedirectPath } from "@/features/auth/auth-service";
import { LoginForm } from "./login-form";

type LoginPageProps = {
  searchParams: Promise<{
    redirectTo?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { redirectTo } = await searchParams;
  const safeRedirectTo = sanitizeRedirectPath(redirectTo, "/");

  await redirectAuthenticatedUser(safeRedirectTo);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-12">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(90,215,255,0.14),transparent_30%),linear-gradient(180deg,#071019_0%,#060b12_100%)]" />
      <div className="relative w-full max-w-md">
        <section className="rounded-[2rem] border border-white/10 bg-slate-950/70 p-8 shadow-2xl shadow-black/40 backdrop-blur sm:p-10">
          <p className="text-xs font-medium tracking-[0.35em] text-sky-300/80 uppercase">
            Private game
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Sign in
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Approved players and admins can sign in with their invited email and
            password.
          </p>
          <div className="mt-8">
            <LoginForm redirectTo={safeRedirectTo} />
          </div>
        </section>
      </div>
    </main>
  );
}
