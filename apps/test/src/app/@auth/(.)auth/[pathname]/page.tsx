// `(.)auth`, not `(...)auth`: interception keys off route segments, and `@auth`
// (a slot) adds none of its own, so it sits at the same level as `auth/[pathname]`.
import AuthView from "./view"

export const dynamic = "force-dynamic"

export default async function AuthPage({ params }: { params: Promise<{ pathname: string }> }) {
  const { pathname } = await params

  return <AuthView pathname={pathname} />
}
