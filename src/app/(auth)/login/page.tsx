import { AuthForm } from "../AuthForm";

export const metadata = { title: "Log in — HireReady" };

export default function LoginPage() {
  return <AuthForm kind="login" />;
}
