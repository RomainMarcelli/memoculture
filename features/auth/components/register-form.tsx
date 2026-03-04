"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

export function RegisterForm() {
  const router = useRouter();
  const pushToast = useUiStore((state) => state.pushToast);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    try {
      const payload = {
        email: email.trim(),
        password,
        ...(name.trim() ? { name: name.trim() } : {})
      };

      await fetchJson("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(payload)
      });

      const signInResult = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false
      });

      if (signInResult?.error) {
        throw new Error("Connexion automatique impossible, connectez-vous manuellement");
      }

      pushToast({ message: "Compte cree", type: "success" });
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={onSubmit}>
      <Input placeholder="Nom (optionnel)" value={name} onChange={(event) => setName(event.target.value)} />
      <Input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />
      <Input
        type="password"
        placeholder="Mot de passe (8+ caracteres)"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        minLength={8}
        required
      />
      <Button className="w-full" disabled={loading} type="submit">
        {loading ? "Creation..." : "Creer le compte"}
      </Button>
    </form>
  );
}
