import { NextResponse, type NextRequest } from "next/server";
import { clienteSecreto } from "@/lib/supabase/secreto";
import { redirecionar, registrarClique } from "@/lib/bio/clique";
import { linkNoAr, linkSobMedida, paginaSobMedida } from "@/lib/bio/sob-medida";

/**
 * O clique de um link de página sob medida: `/r/<slug>/<chave>`. O segmento
 * chama `[id]` porque divide a pasta com `/r/<id>` do construtor, e o Next
 * exige o mesmo nome no mesmo nível — aqui ele é o slug.
 *
 * O destino vem de `src/lib/bio/sob-medida`, nunca da URL: chave que não está
 * no registro dá 404. Daqui em diante é o mesmo clique do `/r/<id>` — grava,
 * repete na CAPI e redireciona, sem deixar falha nenhuma segurar o visitante.
 */

export const dynamic = "force-dynamic";
/**
 * `force-dynamic` não basta: numa rota de API o Next 14 ainda guarda o `fetch`
 * do supabase-js no Data Cache — aqui, por um ano. Foi o que o teste pegou: a
 * página saía do rascunho e o clique seguia dando 404, servindo o "rascunho"
 * guardado. Clique nunca lê banco de cache.
 */
export const fetchCache = "force-no-store";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; chave: string } },
) {
  const dados = paginaSobMedida(params.id);
  const link = dados ? linkSobMedida(dados, params.chave) : null;
  if (!dados || !link) {
    return new NextResponse("Link não encontrado", { status: 404 });
  }

  const { data: pagina, error } = await clienteSecreto()
    .from("link_pages")
    .select("id, slug, pixel_id, active")
    .eq("slug", dados.slug)
    .abortSignal(AbortSignal.timeout(3000))
    .maybeSingle<{ id: string; slug: string; pixel_id: string | null; active: boolean }>();

  // Banco falhou: o visitante segue para o destino, só não conta o clique.
  if (error) console.error(`clique ${dados.slug}: consulta falhou`, error.message);
  else if (!pagina?.active) {
    return new NextResponse("Link não encontrado", { status: 404 });
  }

  // Link fora da janela (promoção que acabou): pode ter sido salvo ou
  // compartilhado. Volta para a bio, sem contar clique.
  if (!linkNoAr(link)) {
    return redirecionar(new URL(`/b/${dados.slug}`, request.url).toString());
  }

  if (pagina) await registrarClique({ request, pagina, botaoId: null, rotulo: link.rotulo });

  return redirecionar(link.url);
}
