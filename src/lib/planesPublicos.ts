import "server-only";
import { createClient } from "@supabase/supabase-js";
import { hoyEnBogota } from "@/lib/admin/horario";
import { aPlanALaVenta, type PlanALaVenta } from "@/lib/admin/planesVenta";
import type { Database } from "@/lib/supabase/tipos";

/**
 * Los planes a la venta para la PORTADA, del más barato al más caro.
 *
 * ⚠️ Sin cookies, como `getCampanaPublica()`: con la sesión, la portada dejaría
 * de ser estática. La tabla `planes` está cerrada a quien no tiene sesión; el
 * público los lee por `planes_publicos()`, que solo devuelve los que se venden
 * y lo que pinta la tarjeta.
 *
 * Nunca rompe la portada: sin variables (la CI compila sin ellas) o con la
 * base caída devuelve `[]` y la sección de planes no se pinta.
 */
export async function getPlanesPublicos(): Promise<PlanALaVenta[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !clave) return [];
  try {
    const supabase = createClient<Database>(url, clave, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.rpc("planes_publicos");
    if (error) {
      console.error("No se pudieron leer los planes para la portada:", error.message);
      return [];
    }
    const hoy = hoyEnBogota();
    return (data ?? []).map((p) => aPlanALaVenta(p, hoy));
  } catch (e) {
    console.error("No se pudieron leer los planes para la portada:", e);
    return [];
  }
}
