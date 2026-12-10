import type { PropsSobMedida } from "./index";
import { LinkRastreado } from "./kit";

/** O desenho mínimo da página que o `verify:fase3` usa — ver `lib/bio/sob-medida/verificacao.ts`. */
export function VerificacaoBio({ slug, rotulos }: PropsSobMedida) {
  return (
    <main>
      <h1>Página de verificação</h1>
      {Object.entries(rotulos).map(([chave, rotulo]) => (
        <LinkRastreado key={chave} slug={slug} chave={chave} rotulo={rotulo}>
          {rotulo}
        </LinkRastreado>
      ))}
    </main>
  );
}
