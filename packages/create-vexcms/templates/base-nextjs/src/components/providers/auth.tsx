import { getToken, getUserOrg } from "~/auth/server";
import { AuthProvider } from "~/context/AuthContext";

export async function AuthServerProvider(props: { children: React.ReactNode }) {
  const [sessionToken, auth] = await Promise.all([getToken(), getUserOrg()]);
  if (!sessionToken) {
    return <AuthProvider value={{ user: null }}>{props.children}</AuthProvider>;
  }
  return <AuthProvider value={auth}>{props.children}</AuthProvider>;
}
