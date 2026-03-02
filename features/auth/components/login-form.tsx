"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUiStore } from "@/store/ui-store";

export function LoginForm() {
  const router = useRouter();
  const pushToast = useUiStore((state) => state.pushToast);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false
    });
    setLoading(false);

    if (result?.error) {
      pushToast({ message: "Identifiants invalides", type: "error" });
      return;
    }

    pushToast({ message: "Connexion réussie", type: "success" });
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form className="space-y-3" onSubmit={onSubmit}>
      <Input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />
      <Input
        type="password"
        placeholder="Mot de passe"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
      />
      <Button className="w-full" disabled={loading} type="submit">
        {loading ? "Connexion..." : "Se connecter"}
      </Button>
    </form>
  );
}
