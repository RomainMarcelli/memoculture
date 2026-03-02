import Link from "next/link";
import { LoginForm } from "@/features/auth/components/login-form";

export default function LoginPage() {
  return (
    <section className="glass space-y-5 p-5">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-primary">MemoCulture</p>
        <h1 className="text-2xl font-semibold">Connexion</h1>
        <p className="text-sm text-slate-400">Reprenez vos révisions avec votre compte.</p>
      </div>
      <LoginForm />
      <p className="text-center text-sm text-slate-400">
        Pas de compte ?{" "}
        <Link href="/register" className="text-primary hover:underline">
          Créer un compte
        </Link>
      </p>
    </section>
  );
}
