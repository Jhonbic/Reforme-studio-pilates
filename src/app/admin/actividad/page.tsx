import { redirect } from "next/navigation";
import { inicioDe } from "@/components/admin/secciones";
import { getUsuarioActual } from "@/lib/admin/queries";

/**
 * La Actividad de reservas ya no es una página (dic 2026, decisión del
 * usuario): la campana abre un panel lateral (`CajonActividad`). Quien tenga
 * guardado el enlace viejo llega a su pantalla de inicio, donde está la campana.
 */
export default async function ActividadPage() {
  const usuario = await getUsuarioActual();
  redirect(inicioDe(usuario?.rol));
}
