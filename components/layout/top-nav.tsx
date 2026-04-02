import { getCurrentUser } from "@/features/auth/auth-service";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { TopNavLinks } from "@/components/layout/top-nav-links";

export async function TopNav() {
  const currentUser = await getCurrentUser();

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-5 sm:pt-5">
      <div className="surface-card-strong mx-auto max-w-6xl rounded-[1.75rem] px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs tracking-[0.34em] text-sky-300/80 uppercase">
              Private game
            </p>
            <p className="font-display mt-2 text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Property Price Game
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            {currentUser ? (
              <div className="surface-card flex min-w-0 items-center gap-3 rounded-full px-3 py-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-300/12 text-sm font-semibold text-sky-100">
                  {(currentUser.displayName || currentUser.email)
                    .slice(0, 1)
                    .toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {currentUser.displayName || currentUser.email}
                  </p>
                  <p className="text-[11px] tracking-[0.22em] text-slate-400 uppercase">
                    {currentUser.role}
                  </p>
                </div>
              </div>
            ) : (
              <div className="surface-card rounded-full px-3 py-2 text-xs tracking-[0.22em] text-slate-300 uppercase">
                Invite only
              </div>
            )}
            {currentUser ? <SignOutButton /> : null}
          </div>
        </div>

        {currentUser ? (
          <div className="mt-4 border-t border-white/8 pt-4">
            <TopNavLinks role={currentUser.role} />
          </div>
        ) : null}
      </div>
    </header>
  );
}
