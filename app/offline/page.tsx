import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-4">
      <Card className="w-full space-y-3">
        <CardTitle>Vous êtes hors ligne</CardTitle>
        <CardDescription>
          MemoCulture reste utilisable en mode cache. Reconnectez-vous pour synchroniser les nouvelles données.
        </CardDescription>
        <Link href="/dashboard">
          <Button className="w-full">Retour à l’application</Button>
        </Link>
      </Card>
    </main>
  );
}
