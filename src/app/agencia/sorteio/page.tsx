import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AgenciaShell } from "@/components/shell";
import { PainelSorteio } from "./painel-sorteio";

export const metadata = { title: "Sorteio" };

export default async function SorteioPage() {
  const supabase = createClient();
  const { data: ehAgencia } = await supabase.rpc("is_agency");
  if (!ehAgencia) redirect("/");

  return (
    <AgenciaShell secao="sorteio" migalha={[{ rotulo: "Sorteio" }]} titulo="Sorteio no Instagram">
      <PainelSorteio />
    </AgenciaShell>
  );
}
