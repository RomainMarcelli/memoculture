import Link from "next/link";
import { RegisterForm } from "@/features/auth/components/register-form";

export default function RegisterPage() {
  return (
    <section className="glass space-y-5 p-5">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-primary">MemoCulture</p>
        <h1 className="text-2xl font-semibold">Créer un compte</h1>
        <p className="text-sm text-slate-400">Stockez et révisez votre culture générale.</p>
      </div>
      <RegisterForm />
      <p className="text-center text-sm text-slate-400">
        Déjà inscrit ?{" "}
        <Link href="/login" className="text-primary hover:underline">
          Se connecter
        </Link>
      </p>
    </section>
  );
}
