"use client";

import { AuthView } from "@daveyplate/better-auth-ui";
import { useRouter, useSearchParams } from "next/navigation";

import AuthViewProvider from "~/auth/AuthViewProvider";
import { Dialog, DialogContent, DialogTitle } from "~/components/ui/dialog";
import { resolveAuthPageTitle } from "~/lib/authPageTitle";

export default function AuthCard({ pathname }: { pathname: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  // `modal=1` (appended by `~/auth/client`'s `signInHref`) distinguishes an explicit
  // sign-in click from a server guard redirect, which also carries `redirectTo`.
  const isGuardRedirect = searchParams.has("redirectTo") && !searchParams.has("modal");
  if (isGuardRedirect) {
    return (
      <AuthViewProvider>
        <main className="absolute inset-0 grid place-items-center">
          <AuthView path={pathname} />
        </main>
      </AuthViewProvider>
    );
  }
  // No in-flow wrapper: the Dialog portals into <body>, so a wrapping <main> would be
  // an empty node here that Next's post-navigation scroll handler jumps to (page
  // scrolls to the bottom behind the modal).
  return (
    <AuthViewProvider>
      <Dialog
        onOpenChange={(open) => {
          if (!open) {
            router.back();
          }
        }}
        open
      >
        <DialogContent
          aria-describedby={undefined}
          className="grid place-items-center bg-transparent shadow-none ring-transparent"
        >
          <DialogTitle className="sr-only">{resolveAuthPageTitle(pathname)}</DialogTitle>
          <AuthView path={pathname} />
        </DialogContent>
      </Dialog>
    </AuthViewProvider>
  );
}
