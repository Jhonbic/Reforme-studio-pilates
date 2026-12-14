"use server";

import { revalidatePath } from "next/cache";
import {
  CATEGORIAS_GASTO,
  CATEGORIAS_INGRESO,
  MAX_COMPROBANTE,
  METODOS_PAGO,
  TIPOS_COMPROBANTE,
  TIPOS_IDENTIFICACION,
} from "./catalogos";
import { fecha as fechaCorta, moneda } from "./format";
import { horaEnBogota, hoyEnBogota, sumarDias } from "./horario";
import { erroresCampana, type BorradorCampana, type CampoCampana } from "./campana";
import { DIAS_ACTIVIDAD, getActividad, getActividadSinVer, getUsuarioActual } from "./queries";
import type { AvisoReserva } from "./actividad";
import type {
  Asistencia,
  BorradorClase,
  BorradorPlan,
  CategoriaGasto,
  CategoriaIngreso,
  MetodoPago,
  RolEquipo,
  TipoClase,
  TipoIdentificacion,
} from "./types";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { crearClienteServidor } from "@/lib/supabase/server";
import { MAYORIA_DE_EDAD, edad, esCorreo, esMovilCO, nombrePropio } from "@/lib/validacion";

/**
 * Lo que el formulario de alta manda al servidor.
 *
 * ⚠️ **Teléfonos en dígitos crudos** («3209078814»), no formateados. La base
 * solo acepta ese formato (`check (telefono ~ '^3\d{9}$')`); «+57 320 907
 * 8814» lo rechazaría. El formato es cosa de la pantalla.
 */
export type AltaCliente = {
  nombre: string;
  tipoIdentificacion: TipoIdentificacion;
  identificacion: string;
  fechaNacimiento: string;
  telefono: string;
  /** Cadena vacía si no lo dio. */
  correo: string;
  eps: string;
  emergenciaNombre: string;
  emergenciaTelefono: string;
  /** Solo si es menor de edad. */
  acudiente?: { nombre: string; identificacion: string; telefono: string };
  aceptaTerminos: boolean;
};

export type ResultadoAlta =
  | { ok: true; id: string }
  | { ok: false; error: string; campo?: "identificacion" | "correo" };

/**
 * El primer problema que se encuentre, o `null`.
 *
 * ⚠️ **Se vuelve a validar TODO aunque el formulario ya lo haya hecho.** Una
 * server action es un endpoint público: cualquiera puede llamarla con lo que
 * quiera, sin pasar por el formulario. Los mensajes son cortos a propósito:
 * con el formulario de por medio no deberían verse nunca.
 */
function problemaDe(
  a: AltaCliente,
  hoy: string,
  puedenFaltar: Partial<Record<keyof AltaCliente, boolean>> = {},
): string | null {
  /* Al EDITAR, lo que la ficha ya tenía vacío (clientes de la web o de antes)
     puede seguir vacío; si se rellena, se valida igual que en el alta. */
  const vacio = (k: keyof AltaCliente) => puedenFaltar[k] === true && !String(a[k] ?? "").trim();
  if (a.nombre.trim().length < 3) return "Falta el nombre.";
  if (!TIPOS_IDENTIFICACION.includes(a.tipoIdentificacion))
    return "Tipo de documento no válido.";
  if (!/^[A-Z0-9]{4,15}$/.test(a.identificacion))
    return "Número de documento no válido.";
  if (
    !vacio("fechaNacimiento") &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(a.fechaNacimiento) || a.fechaNacimiento > hoy)
  )
    return "Fecha de nacimiento no válida.";
  if (!vacio("telefono") && !esMovilCO(a.telefono)) return "Teléfono no válido.";
  // Obligatorio (oct 2026): es su usuario para la web, y sin él no hay contraseña.
  if (!esCorreo(a.correo.trim().toLowerCase())) return "Falta el correo o no es válido.";
  if (!vacio("eps") && !a.eps.trim()) return "Falta la EPS.";
  if (!vacio("emergenciaNombre") && a.emergenciaNombre.trim().length < 3)
    return "Falta el contacto de emergencia.";
  if (!vacio("emergenciaTelefono") && !esMovilCO(a.emergenciaTelefono))
    return "Teléfono de emergencia no válido.";

  // La minoría de edad se decide AQUÍ, con la fecha del servidor, y no se
  // cree la del navegador: si no, bastaría con no mandar acudiente.
  const anios = a.fechaNacimiento ? edad(a.fechaNacimiento, hoy) : null;
  if (anios !== null && anios < MAYORIA_DE_EDAD) {
    const t = a.acudiente;
    if (!t || t.nombre.trim().length < 3 || !t.identificacion || !esMovilCO(t.telefono))
      return "Un menor necesita los datos de su acudiente.";
  }

  if (!a.aceptaTerminos) return "Faltan los términos y condiciones.";
  return null;
}

/** 23505 en `clientes`: dice si chocó el correo o el documento, y en qué campo. */
function repetido(mensaje: string): ResultadoAlta {
  return mensaje.includes("correo")
    ? { ok: false, campo: "correo", error: "Ese correo ya es de otro cliente." }
    : { ok: false, campo: "identificacion", error: "Ya hay otro cliente con ese tipo y número de documento." };
}

/**
 * Da de alta a un cliente. **Sin plan**: se le asigna después (decisión del
 * usuario), así que sale en el listado como «Sin plan» hasta entonces.
 *
 * Quién puede: Administración y Recepción. Lo comprueba aquí para dar un
 * mensaje claro, y lo vuelve a impedir RLS (`es_mostrador()`) aunque esta
 * comprobación fallara.
 */
export async function crearCliente(a: AltaCliente): Promise<ResultadoAlta> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración" && usuario?.rol !== "Recepción") {
    return { ok: false, error: "Tu rol no puede dar de alta clientes." };
  }

  const problema = problemaDe(a, hoyEnBogota());
  if (problema) return { ok: false, error: problema };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("clientes")
    .insert({
      // Los nombres de persona se guardan con `nombrePropio`: «laura GUTIÉRREZ»
      // y «Laura Gutiérrez» no pueden quedar como dos formas del mismo cliente.
      nombre: nombrePropio(a.nombre),
      tipo_identificacion: a.tipoIdentificacion,
      identificacion: a.identificacion,
      fecha_nacimiento: a.fechaNacimiento,
      telefono: a.telefono,
      correo: a.correo.trim().toLowerCase() || null,
      eps: a.eps.trim(),
      emergencia_nombre: nombrePropio(a.emergenciaNombre),
      emergencia_telefono: a.emergenciaTelefono,
      acudiente_nombre: a.acudiente ? nombrePropio(a.acudiente.nombre) : null,
      acudiente_identificacion: a.acudiente?.identificacion ?? null,
      acudiente_telefono: a.acudiente?.telefono ?? null,
      acepta_terminos: a.aceptaTerminos,
    })
    .select("id")
    .single();

  if (error) {
    // 23505 = clave única. El formulario ya avisa de documentos repetidos,
    // pero con la lista que había al ABRIR la página: otra recepcionista
    // pudo dar de alta a la misma persona entre medias.
    if (error.code === "23505") return repetido(error.message);
    return { ok: false, error: `No se pudo guardar: ${error.message}` };
  }

  // El listado, la ficha y el dashboard se pintan en el servidor: sin esto
  // seguirían enseñando la versión de antes del alta.
  revalidatePath("/admin/usuarios");
  revalidatePath("/admin");
  return { ok: true, id: data.id };
}

/**
 * Guarda los datos de un cliente que ya existe. Las MISMAS reglas que el alta
 * (`problemaDe`): un formulario de edición más permisivo que el de alta
 * dejaría colar por la puerta de atrás lo que el alta impide.
 *
 * Al pasar de menor a adulto (corrigiendo la fecha), el acudiente se borra:
 * guardado, diría que alguien firma por un adulto.
 */
export async function editarCliente(id: string, a: AltaCliente): Promise<ResultadoAlta> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración" && usuario?.rol !== "Recepción") {
    return { ok: false, error: "Tu rol no puede editar clientes." };
  }
  if (!UUID_VALIDO.test(id)) return { ok: false, error: "Cliente no válido." };

  const supabase = await crearClienteServidor();
  const { data: actual } = await supabase
    .from("clientes")
    .select("fecha_nacimiento, telefono, eps, emergencia_nombre, emergencia_telefono")
    .eq("id", id)
    .maybeSingle();
  if (!actual) return { ok: false, error: "Ese cliente ya no existe." };
  const problema = problemaDe(a, hoyEnBogota(), {
    fechaNacimiento: !actual.fecha_nacimiento,
    telefono: !actual.telefono,
    eps: !actual.eps,
    emergenciaNombre: !actual.emergencia_nombre,
    emergenciaTelefono: !actual.emergencia_telefono,
  });
  if (problema) return { ok: false, error: problema };

  const { error, count } = await supabase
    .from("clientes")
    .update(
      {
        nombre: nombrePropio(a.nombre),
        tipo_identificacion: a.tipoIdentificacion,
        identificacion: a.identificacion,
        // Vacío es NULL, no cadena vacía: la base no acepta "" como fecha ni
        // como teléfono.
        fecha_nacimiento: a.fechaNacimiento || null,
        telefono: a.telefono || null,
        correo: a.correo.trim().toLowerCase() || null,
        eps: a.eps.trim() || null,
        emergencia_nombre: nombrePropio(a.emergenciaNombre) || null,
        emergencia_telefono: a.emergenciaTelefono || null,
        acudiente_nombre: a.acudiente ? nombrePropio(a.acudiente.nombre) : null,
        acudiente_identificacion: a.acudiente?.identificacion ?? null,
        acudiente_telefono: a.acudiente?.telefono ?? null,
        acepta_terminos: a.aceptaTerminos,
      },
      { count: "exact" },
    )
    .eq("id", id);

  if (error) {
    if (error.code === "23505") return repetido(error.message);
    return { ok: false, error: `No se pudo guardar: ${error.message}` };
  }
  if (count === 0) return { ok: false, error: "Ese cliente ya no existe." };

  revalidatePath("/admin/usuarios", "layout");
  revalidatePath("/admin");
  return { ok: true, id };
}

export type ResultadoBaja = { ok: true; reservasQuitadas: number } | { ok: false; error: string };

/**
 * Da de baja a un cliente (`dar_de_baja` en la base): no se borra nada de su
 * historia; se le quitan las reservas de clases que no han empezado y deja de
 * poder reservar o comprar plan hasta que se le reactive.
 */
export async function darDeBaja(id: string, motivo: string): Promise<ResultadoBaja> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración" && usuario?.rol !== "Recepción") {
    return { ok: false, error: "Tu rol no puede dar de baja clientes." };
  }
  if (!UUID_VALIDO.test(id)) return { ok: false, error: "Cliente no válido." };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("dar_de_baja", {
    p_cliente: id,
    p_motivo: motivo.trim().slice(0, 200),
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/usuarios", "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/clases");
  return { ok: true, reservasQuitadas: (data as { reservas_quitadas: number }).reservas_quitadas };
}

/** Vuelve a ser cliente del estudio. */
export async function reactivarCliente(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración" && usuario?.rol !== "Recepción") {
    return { ok: false, error: "Tu rol no puede reactivar clientes." };
  }
  if (!UUID_VALIDO.test(id)) return { ok: false, error: "Cliente no válido." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("reactivar_cliente", { p_cliente: id });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/usuarios", "layout");
  revalidatePath("/admin");
  return { ok: true };
}

/* ======================================================================
   Gastos
   ====================================================================== */


/* Guardas de tipo: lo que llega en un `FormData` es texto cualquiera, y así
   el `insert` recibe el tipo del enum sin forzarlo con `as`. */
const esCategoria = (v: string): v is CategoriaGasto =>
  (CATEGORIAS_GASTO as string[]).includes(v);
const esMetodo = (v: string): v is MetodoPago =>
  (METODOS_PAGO as string[]).includes(v);

export type ResultadoGasto = { ok: true } | { ok: false; error: string };

/**
 * Registra un gasto, con su comprobante si lo hay.
 *
 * Llega como `FormData` y no como objeto porque trae un archivo: los `File`
 * solo cruzan a una server action dentro de un `FormData`.
 *
 * Solo Administración (RLS: `gastos` y el bucket `comprobantes` son de ese
 * rol). El archivo se sube PRIMERO y, si luego falla el `insert`, se borra:
 * un comprobante sin gasto es un archivo huérfano que nadie encontraría.
 *
 * ⚠️ El comprobante se guarda como RUTA dentro del bucket, no como URL: el
 * bucket es privado y las URL firmadas caducan.
 */
export async function registrarGasto(datos: FormData): Promise<ResultadoGasto> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración") {
    return { ok: false, error: "Solo Administración puede registrar gastos." };
  }

  const categoria = String(datos.get("categoria") ?? "");
  const concepto = String(datos.get("concepto") ?? "").trim();
  const importe = Number(datos.get("importe"));
  const fecha = String(datos.get("fecha") ?? "");
  const metodo = String(datos.get("metodo") ?? "");
  const archivo = datos.get("comprobante");

  if (!esCategoria(categoria)) return { ok: false, error: "Categoría no válida." };
  if (concepto.length < 3) return { ok: false, error: "Falta el concepto." };
  if (!Number.isInteger(importe) || importe <= 0) return { ok: false, error: "Importe no válido." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha > hoyEnBogota())
    return { ok: false, error: "La fecha no puede ser posterior a hoy." };
  if (!esMetodo(metodo)) return { ok: false, error: "Método de pago no válido." };

  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let ruta: string | null = null;
  if (archivo instanceof File && archivo.size > 0) {
    if (!TIPOS_COMPROBANTE.includes(archivo.type))
      return { ok: false, error: "El comprobante tiene que ser una foto o un PDF." };
    if (archivo.size > MAX_COMPROBANTE)
      return { ok: false, error: "El comprobante pasa de 3,5 MB." };

    // Por año y mes para que el bucket se pueda recorrer a mano; el nombre es
    // aleatorio para que dos facturas «factura.pdf» no se pisen.
    const ext = archivo.name.split(".").pop()?.toLowerCase() || "bin";
    ruta = `${fecha.slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
    const subida = await supabase.storage
      .from("comprobantes")
      .upload(ruta, archivo, { contentType: archivo.type });
    if (subida.error) return { ok: false, error: `No se pudo subir el comprobante: ${subida.error.message}` };
  }

  const { error } = await supabase.from("gastos").insert({
    categoria,
    concepto,
    importe,
    fecha,
    metodo,
    comprobante_path: ruta,
    registrado_por: user?.id ?? null,
  });

  if (error) {
    if (ruta) await supabase.storage.from("comprobantes").remove([ruta]);
    return { ok: false, error: `No se pudo guardar el gasto: ${error.message}` };
  }

  revalidatePath("/admin/finanzas");
  revalidatePath("/admin");
  return { ok: true };
}

/**
 * Enlace temporal (60 s) para ver el comprobante de un gasto.
 *
 * Se pide al pulsar «Ver comprobante» y no al cargar el libro: firmar una URL
 * por fila en cada carga sería un viaje al servidor de Storage por gasto, y
 * caducarían antes de que nadie las usara. RLS del bucket: solo Administración.
 */
export async function urlComprobante(gastoId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("gastos")
    .select("comprobante_path")
    .eq("id", gastoId)
    .maybeSingle();
  if (!data?.comprobante_path) return null;

  const firmada = await supabase.storage
    .from("comprobantes")
    .createSignedUrl(data.comprobante_path, 60);
  return firmada.data?.signedUrl ?? null;
}

/* ----------------------------------------------------------------------
   Corregir movimientos (dic 2026)
   ---------------------------------------------------------------------- */

export type CambioMovimiento = {
  importe: number;
  metodo: string;
  fecha: string;
};

/** Lo común a cobros y gastos. `null` si está bien. */
function problemaMovimiento(c: CambioMovimiento, puedeSerCero = false): string | null {
  if (!Number.isInteger(c.importe) || c.importe < 0 || (c.importe === 0 && !puedeSerCero))
    return puedeSerCero ? "El importe no puede ser negativo." : "El importe tiene que ser mayor que 0.";
  if (!esMetodo(c.metodo)) return "Método de pago no válido.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.fecha) || c.fecha > hoyEnBogota())
    return "La fecha no puede ser posterior a hoy.";
  return null;
}

function revalidarFinanzas(clienteId?: string) {
  revalidatePath("/admin/finanzas");
  revalidatePath("/admin/estadisticas");
  revalidatePath("/admin");
  if (clienteId) revalidatePath(`/admin/usuarios/${clienteId}`);
}

/**
 * Corrige un cobro: un plan vendido por fuera con un descuento que la web no
 * tenía, un método mal puesto…
 *
 * Lo hace la función de base `corregir_cobro` (solo Administración), que
 * deja el importe original, el motivo y quién lo cambió, y mueve la
 * membresía con el cobro para que el cliente no quede «debiendo» el
 * descuento. Un UPDATE directo sobre `pagos` sigue sin estar permitido.
 */
export async function corregirCobro(
  pagoId: string,
  cambio: CambioMovimiento,
  motivo: string,
): Promise<ResultadoGasto> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración") {
    return { ok: false, error: "Solo Administración puede corregir cobros." };
  }
  if (!UUID_VALIDO.test(pagoId)) return { ok: false, error: "Cobro no válido." };
  // Un cobro corregido puede quedar en $0 (plan regalado); un gasto, no.
  const problema = problemaMovimiento(cambio, true);
  if (problema) return { ok: false, error: problema };
  if (motivo.trim().length < 3) return { ok: false, error: "Escribe el motivo de la corrección." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("corregir_cobro", {
    p_pago: pagoId,
    p_importe: cambio.importe,
    p_metodo: cambio.metodo as MetodoPago,
    p_fecha: cambio.fecha,
    p_motivo: motivo.trim().slice(0, 300),
  });
  if (error) {
    // `check (importe >= 0)` de la membresía: no debería pasar nunca (lo
    // pagado nunca supera su importe), pero si pasa, que se entienda.
    if (error.code === "23514")
      return { ok: false, error: "Con ese importe la membresía quedaría en negativo. Revisa la cifra." };
    return { ok: false, error: `No se pudo corregir el cobro: ${error.message}` };
  }

  const { data } = await supabase.from("pagos").select("cliente_id").eq("id", pagoId).maybeSingle();
  revalidarFinanzas(data?.cliente_id);
  return { ok: true };
}

/**
 * Edita un gasto (sin tocar su comprobante). RLS ya da a Administración el
 * UPDATE de `gastos`; el trigger `gastos_no_futuros` frena una fecha futura.
 */
export async function editarGasto(
  gastoId: string,
  cambio: CambioMovimiento & { categoria: string; concepto: string },
): Promise<ResultadoGasto> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración") {
    return { ok: false, error: "Solo Administración puede editar gastos." };
  }
  if (!UUID_VALIDO.test(gastoId)) return { ok: false, error: "Gasto no válido." };
  const problema = problemaMovimiento(cambio);
  if (problema) return { ok: false, error: problema };
  if (!esCategoria(cambio.categoria)) return { ok: false, error: "Categoría no válida." };
  const concepto = cambio.concepto.trim();
  if (concepto.length < 3) return { ok: false, error: "Falta el concepto." };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("gastos")
    .update({
      categoria: cambio.categoria,
      concepto,
      importe: cambio.importe,
      fecha: cambio.fecha,
      metodo: cambio.metodo as MetodoPago,
    })
    .eq("id", gastoId)
    .select("id");
  if (error) return { ok: false, error: `No se pudo guardar el gasto: ${error.message}` };
  // Sin fila devuelta: no existe o RLS no lo dejó (el UPDATE no da error).
  if (!data?.length) return { ok: false, error: "No se encontró ese gasto." };

  revalidarFinanzas();
  return { ok: true };
}

/* ----------------------------------------------------------------------
   Ingresos sueltos (dic 2026): dinero que entra sin cliente registrado
   ---------------------------------------------------------------------- */

const esCategoriaIngreso = (v: string): v is CategoriaIngreso =>
  (CATEGORIAS_INGRESO as string[]).includes(v);

export type BorradorIngreso = CambioMovimiento & { categoria: string; detalle: string };

function problemaIngreso(i: BorradorIngreso): string | null {
  const problema = problemaMovimiento(i);
  if (problema) return problema;
  if (!esCategoriaIngreso(i.categoria)) return "Categoría no válida.";
  if (i.detalle.trim().length > 200) return "El detalle pasa de 200 caracteres.";
  return null;
}

/**
 * Anota un ingreso sin cliente: alguien que vino a una sola clase y no se
 * dio de alta. Solo Administración (RLS de `ingresos`), como los gastos.
 */
export async function registrarIngreso(i: BorradorIngreso): Promise<ResultadoGasto> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración") {
    return { ok: false, error: "Solo Administración puede registrar ingresos." };
  }
  const problema = problemaIngreso(i);
  if (problema) return { ok: false, error: problema };

  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { error } = await supabase.from("ingresos").insert({
    categoria: i.categoria as CategoriaIngreso,
    detalle: i.detalle.trim() || null,
    importe: i.importe,
    fecha: i.fecha,
    metodo: i.metodo as MetodoPago,
    registrado_por: user?.id ?? null,
  });
  if (error) return { ok: false, error: `No se pudo guardar el ingreso: ${error.message}` };

  revalidarFinanzas();
  return { ok: true };
}

export async function editarIngreso(id: string, i: BorradorIngreso): Promise<ResultadoGasto> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración") {
    return { ok: false, error: "Solo Administración puede editar ingresos." };
  }
  if (!UUID_VALIDO.test(id)) return { ok: false, error: "Ingreso no válido." };
  const problema = problemaIngreso(i);
  if (problema) return { ok: false, error: problema };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("ingresos")
    .update({
      categoria: i.categoria as CategoriaIngreso,
      detalle: i.detalle.trim() || null,
      importe: i.importe,
      fecha: i.fecha,
      metodo: i.metodo as MetodoPago,
    })
    .eq("id", id)
    .select("id");
  if (error) return { ok: false, error: `No se pudo guardar el ingreso: ${error.message}` };
  if (!data?.length) return { ok: false, error: "No se encontró ese ingreso." };

  revalidarFinanzas();
  return { ok: true };
}

/* ----------------------------------------------------------------------
   Cuentas por cobrar (dic 2026): gente que va a pagar y no ha pagado
   ---------------------------------------------------------------------- */

export type BorradorPorCobrar = {
  nombre: string;
  categoria: string;
  detalle: string;
  importe: number;
  /** Vacío si no dijo cuándo. */
  pagaraEl: string;
};

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

function problemaPorCobrar(c: BorradorPorCobrar): string | null {
  const nombre = c.nombre.trim();
  if (nombre.length < 2) return "Escribe quién debe.";
  if (nombre.length > 120) return "El nombre pasa de 120 caracteres.";
  if (!esCategoriaIngreso(c.categoria)) return "Categoría no válida.";
  if (c.detalle.trim().length > 200) return "El detalle pasa de 200 caracteres.";
  if (!Number.isInteger(c.importe) || c.importe <= 0) return "El importe tiene que ser mayor que 0.";
  if (c.pagaraEl && !FECHA_ISO.test(c.pagaraEl)) return "Fecha de pago no válida.";
  return null;
}

async function soloAdmin(): Promise<string | null> {
  const usuario = await getUsuarioActual();
  return usuario?.rol === "Administración" ? null : "Solo Administración lleva las cuentas por cobrar.";
}

function filaPorCobrar(c: BorradorPorCobrar) {
  return {
    nombre: nombrePropio(c.nombre),
    categoria: c.categoria as CategoriaIngreso,
    detalle: c.detalle.trim() || null,
    importe: c.importe,
    pagara_el: c.pagaraEl || null,
  };
}

export async function anotarPorCobrar(c: BorradorPorCobrar): Promise<ResultadoGasto> {
  const prohibido = await soloAdmin();
  if (prohibido) return { ok: false, error: prohibido };
  const problema = problemaPorCobrar(c);
  if (problema) return { ok: false, error: problema };

  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { error } = await supabase
    .from("por_cobrar")
    .insert({ ...filaPorCobrar(c), registrado_por: user?.id ?? null });
  if (error) return { ok: false, error: `No se pudo anotar: ${error.message}` };

  revalidatePath("/admin/finanzas");
  return { ok: true };
}

export async function editarPorCobrar(id: string, c: BorradorPorCobrar): Promise<ResultadoGasto> {
  const prohibido = await soloAdmin();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(id)) return { ok: false, error: "Cuenta no válida." };
  const problema = problemaPorCobrar(c);
  if (problema) return { ok: false, error: problema };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("por_cobrar")
    .update(filaPorCobrar(c))
    .eq("id", id)
    .is("cobrado_en", null)
    .select("id");
  if (error) return { ok: false, error: `No se pudo guardar: ${error.message}` };
  if (!data?.length) return { ok: false, error: "Esa cuenta ya no está pendiente." };

  revalidatePath("/admin/finanzas");
  return { ok: true };
}

/** Quitar una deuda que ya no se va a cobrar (o se anotó por error). */
export async function quitarPorCobrar(id: string): Promise<ResultadoGasto> {
  const prohibido = await soloAdmin();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(id)) return { ok: false, error: "Cuenta no válida." };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("por_cobrar")
    .delete()
    .eq("id", id)
    .is("cobrado_en", null)
    .select("id");
  if (error) return { ok: false, error: `No se pudo quitar: ${error.message}` };
  if (!data?.length) return { ok: false, error: "Esa cuenta ya no está pendiente." };

  revalidatePath("/admin/finanzas");
  return { ok: true };
}

/**
 * Pagó: `cobrar_cuenta` crea el ingreso suelto y marca la deuda cobrada en
 * una sola transacción.
 */
export async function cobrarCuenta(id: string, metodo: string, fecha: string): Promise<ResultadoGasto> {
  const prohibido = await soloAdmin();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(id)) return { ok: false, error: "Cuenta no válida." };
  if (!esMetodo(metodo)) return { ok: false, error: "Método de pago no válido." };
  if (!FECHA_ISO.test(fecha) || fecha > hoyEnBogota())
    return { ok: false, error: "La fecha no puede ser posterior a hoy." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("cobrar_cuenta", {
    p_cuenta: id,
    p_metodo: metodo as MetodoPago,
    p_fecha: fecha,
  });
  if (error) return { ok: false, error: error.message };

  revalidarFinanzas();
  return { ok: true };
}

/* ======================================================================
   Planes
   ====================================================================== */

export type ResultadoPlan =
  | { ok: true }
  | { ok: false; error: string; campo?: "nombre" | "clases" | "descuento" };

/** Las rutas que enseñan nombres o precios de planes. */
function revalidarPlanes() {
  revalidatePath("/admin/planes");
  revalidatePath("/admin/usuarios");
  revalidatePath("/admin");
  // El catálogo y los descuentos los ve también el cliente.
  revalidatePath("/mi-cuenta", "layout");
  // Y la portada, que los enseña a cualquiera: sin esto tardaría hasta un
  // minuto (su `revalidate`) en enseñar un precio nuevo.
  revalidatePath("/");
}

async function soloAdministracion(): Promise<string | null> {
  const usuario = await getUsuarioActual();
  return usuario?.rol === "Administración"
    ? null
    : "Solo Administración puede cambiar el catálogo de planes.";
}

/**
 * Crea un plan (`id` nulo) o guarda los cambios de uno existente.
 *
 * ⚠️ **Cambiar el precio NO cambia lo que pagó nadie**: cada membresía copia
 * su importe al contratarse (`membresias.importe`). El precio nuevo vale para
 * las altas y renovaciones de aquí en adelante.
 */
export async function guardarPlan(
  id: string | null,
  b: BorradorPlan,
): Promise<ResultadoPlan> {
  const prohibido = await soloAdministracion();
  if (prohibido) return { ok: false, error: prohibido };

  const nombre = b.nombre.trim();
  if (nombre.length < 3) return { ok: false, campo: "nombre", error: "El nombre necesita al menos 3 caracteres." };
  if (!Number.isInteger(b.precio) || b.precio <= 0) return { ok: false, error: "Precio no válido." };
  if (!Number.isInteger(b.vigenciaDias) || b.vigenciaDias <= 0) return { ok: false, error: "Vigencia no válida." };
  if (!["Mat", "Reformer", "Fusión"].includes(b.modalidad)) return { ok: false, error: "Modalidad no válida." };
  // Solo cuentan las bolsas de la modalidad: un plan Mat no trae Reformer.
  const reformer = b.modalidad === "Mat" ? 0 : b.clasesReformer;
  const mat = b.modalidad === "Reformer" ? 0 : b.clasesMat;
  const valida = (n: number) => Number.isInteger(n) && n > 0 && n <= 100;
  if ((b.modalidad !== "Mat" && !valida(reformer)) || (b.modalidad !== "Reformer" && !valida(mat)))
    return { ok: false, campo: "clases", error: "Indica cuántas clases trae de cada tipo (de 1 a 100)." };

  // Descuento: sin porcentaje no hay fecha (la base también lo exige).
  const pct = b.descuentoPct;
  const hasta = pct === null ? null : b.descuentoHasta;
  if (pct !== null && (!Number.isInteger(pct) || pct < 1 || pct > 90))
    return { ok: false, campo: "descuento", error: "El descuento va del 1 al 90 %." };
  if (hasta !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(hasta) || hasta < hoyEnBogota()))
    return { ok: false, campo: "descuento", error: "La fecha de fin del descuento ya pasó." };

  const fila = {
    nombre,
    precio: b.precio,
    vigencia_dias: b.vigenciaDias,
    modalidad: b.modalidad,
    clases_reformer: reformer,
    clases_mat: mat,
    se_vende: b.seVende,
    descripcion: b.descripcion.trim(),
    caracteristicas: b.caracteristicas.map((c) => c.trim()).filter(Boolean),
    descuento_pct: pct,
    descuento_hasta: hasta,
    // Marcar uno apaga el anterior: lo hace el trigger `planes_un_destacado`.
    destacado: b.destacado,
  };

  const supabase = await crearClienteServidor();
  const { error } = id
    ? await supabase.from("planes").update(fila).eq("id", id)
    : await supabase.from("planes").insert(fila);

  if (error) {
    // `nombre` es único: dos planes «Mensual» serían indistinguibles en el
    // listado de clientes, que enseña el plan por nombre.
    if (error.code === "23505") return { ok: false, campo: "nombre", error: "Ya hay un plan con ese nombre." };
    return { ok: false, error: `No se pudo guardar el plan: ${error.message}` };
  }

  revalidarPlanes();
  return { ok: true };
}

/**
 * Pone un plan a la venta o lo retira, sin tocar nada más.
 *
 * Es la alternativa a borrar: quien ya lo tiene lo conserva, pero deja de
 * ofrecerse.
 */
export async function cambiarVentaPlan(id: string, seVende: boolean): Promise<ResultadoPlan> {
  const prohibido = await soloAdministracion();
  if (prohibido) return { ok: false, error: prohibido };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("planes").update({ se_vende: seVende }).eq("id", id);
  if (error) return { ok: false, error: `No se pudo cambiar el plan: ${error.message}` };

  revalidarPlanes();
  return { ok: true };
}

/**
 * Borra un plan.
 *
 * ⚠️ La base NO deja borrar un plan que alguien haya contratado alguna vez
 * (`membresias.plan_id ... on delete restrict`): el historial de pagos de esa
 * persona lo necesita. No basta con que hoy no lo tenga nadie; cuenta el
 * pasado. Ese caso vuelve como un mensaje que propone retirarlo de la venta.
 */
export async function eliminarPlan(id: string): Promise<ResultadoPlan> {
  const prohibido = await soloAdministracion();
  if (prohibido) return { ok: false, error: prohibido };

  const supabase = await crearClienteServidor();
  const { error, count } = await supabase
    .from("planes")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    if (error.code === "23503") {
      return {
        ok: false,
        error: "No se puede eliminar: hay clientes que lo contrataron alguna vez y su historial lo necesita. Márcalo como «no se vende».",
      };
    }
    return { ok: false, error: `No se pudo eliminar el plan: ${error.message}` };
  }
  // Sin error y sin filas: RLS lo filtró o ya no existía. No es un éxito.
  if (count === 0) return { ok: false, error: "El plan ya no existe." };

  revalidarPlanes();
  return { ok: true };
}

/* ======================================================================
   Asignar plan y cobrar
   ====================================================================== */

export type ResultadoAsignacion =
  | {
      ok: true;
      /** Al asignar un plan: lo que se cobró DE VERDAD por la membresía y el
       *  % de apertura que eligió la base (`null` = precio normal). Puede no
       *  ser lo anunciado si otra venta se llevó el último cupo del tramo. */
      importe?: number;
      aperturaPct?: number | null;
    }
  | { ok: false; error: string };

const UUID_VALIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Le asigna un plan a un cliente y registra el cobro: alta de su primer plan
 * o renovación, es la misma operación.
 *
 * Lo hace la función de base `registrar_membresia` (migración
 * `20261001150000`), en UNA transacción: membresía y pago entran juntos o no
 * entra ninguno. Allí se decide también la fecha de inicio (hoy, aunque
 * tenga otro plan vigente: las clases se suman; o al acabar el actual, si se
 * elige) y se copia el precio.
 *
 * Quién: Administración y Recepción (el mostrador). Se comprueba aquí para dar
 * un mensaje claro, y RLS lo vuelve a impedir dentro de la función.
 */
export async function asignarPlan(
  clienteId: string,
  planId: string,
  metodo: string,
  /** Empieza al acabar el plan actual en vez de hoy (lo elige el mostrador). */
  alAcabar = false,
): Promise<ResultadoAsignacion> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración" && usuario?.rol !== "Recepción") {
    return { ok: false, error: "Tu rol no puede registrar cobros." };
  }
  if (!UUID_VALIDO.test(clienteId) || !UUID_VALIDO.test(planId)) {
    return { ok: false, error: "Cliente o plan no válido." };
  }
  if (!esMetodo(metodo)) return { ok: false, error: "Método de pago no válido." };

  const supabase = await crearClienteServidor();
  // Siempre el plan entero (nov 2026): la base ya no acepta abonos.
  const { data: membresiaId, error } = await supabase.rpc("registrar_membresia", {
    p_cliente: clienteId,
    p_plan: planId,
    p_metodo: metodo,
    // Solo si se pide: con 3 argumentos la llamada vale con y sin la
    // migración `20261214120000` (la de 4 tiene default «hoy»).
    ...(alAcabar === true ? { p_al_acabar: true } : {}),
  });

  if (error) {
    // Los `raise exception` de la función ya traen el mensaje para personas
    // («Ese plan ya no se vende.»); el resto, con su texto técnico.
    if (error.code === "P0001" || error.code === "P0002") return { ok: false, error: error.message };
    return { ok: false, error: `No se pudo registrar: ${error.message}` };
  }

  // Cambian la ficha, el listado (estado y vence), Finanzas (el cobro),
  // Planes (clientes por plan) y el dashboard.
  revalidatePath(`/admin/usuarios/${clienteId}`);
  revalidatePath("/admin/usuarios");
  revalidatePath("/admin/finanzas");
  revalidatePath("/admin/planes");
  revalidatePath("/admin");
  // El contador de la campaña de descuento: portada y área de cliente.
  revalidatePath("/");
  revalidatePath("/mi-cuenta", "layout");

  // Lo que eligió la base (el tramo de la campaña lo decide ella, con su
  // candado): el aviso tiene que contar lo que pasó, no lo que se anunció.
  const { data: m } = await supabase
    .from("membresias")
    .select("importe, campana_pct")
    .eq("id", membresiaId)
    .maybeSingle();
  return { ok: true, importe: m?.importe, aperturaPct: m?.campana_pct ?? null };
}

/**
 * Cobra (todo o una parte) lo que falta de una membresía. La base no deja
 * cobrar más de lo que se debe (`pagos_no_superan_membresia`), tampoco si dos
 * personas cobran a la vez.
 */
export async function registrarPago(
  membresiaId: string,
  importe: number,
  metodo: string,
): Promise<ResultadoAsignacion> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración" && usuario?.rol !== "Recepción") {
    return { ok: false, error: "Tu rol no puede registrar cobros." };
  }
  if (!UUID_VALIDO.test(membresiaId)) return { ok: false, error: "Membresía no válida." };
  if (!esMetodo(metodo)) return { ok: false, error: "Método de pago no válido." };
  if (!Number.isInteger(importe) || importe <= 0)
    return { ok: false, error: "Escribe cuánto paga." };

  const supabase = await crearClienteServidor();
  const { data: debe, error: errorDebe } = await supabase
    .from("membresias_pendientes")
    .select("cliente_id, pendiente")
    .eq("membresia_id", membresiaId)
    .maybeSingle();
  if (errorDebe) return { ok: false, error: `No se pudo comprobar la deuda: ${errorDebe.message}` };
  if (!debe?.cliente_id || !debe.pendiente) return { ok: false, error: "Esa membresía ya está pagada." };
  if (importe > debe.pendiente)
    return { ok: false, error: `Solo falta por cobrar ${moneda(debe.pendiente)}.` };

  const { error } = await supabase.from("pagos").insert({
    cliente_id: debe.cliente_id,
    membresia_id: membresiaId,
    metodo,
    fecha: hoyEnBogota(),
    importe,
  });
  if (error) {
    // Otra persona cobró entre medias: la base lo frena.
    if (error.code === "P0001")
      return { ok: false, error: "Alguien cobró a la vez: vuelve a abrir la ficha y mira lo que falta." };
    return { ok: false, error: `No se pudo registrar el pago: ${error.message}` };
  }
  revalidatePath(`/admin/usuarios/${debe.cliente_id}`);
  revalidatePath("/admin/usuarios");
  revalidatePath("/admin/finanzas");
  revalidatePath("/admin");
  return { ok: true };
}

/* ======================================================================
   Equipo
   ====================================================================== */

const ROLES: RolEquipo[] = ["Administración", "Recepción", "Instructora"];
const esRol = (v: string): v is RolEquipo => (ROLES as string[]).includes(v);

export type ResultadoEquipo =
  | { ok: true; contrasena?: string; aviso?: string }
  | { ok: false; error: string; campo?: "correo" };

/**
 * Contraseña temporal de 12 caracteres, sin los que se confunden al dictarla
 * o copiarla a mano (0/O, 1/l/I). Con `crypto`, no `Math.random`: es una
 * credencial.
 */
function contrasenaTemporal(): string {
  const letras = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const azar = new Uint32Array(12);
  crypto.getRandomValues(azar);
  return Array.from(azar, (n) => letras[n % letras.length]).join("");
}

/** La sesión de Administración, o un error para devolver tal cual. */
async function adminActual(): Promise<{ id: string } | { error: string }> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración") {
    return { error: "Solo Administración puede gestionar el equipo." };
  }
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getUser();
  return data.user ? { id: data.user.id } : { error: "Tu sesión caducó. Vuelve a entrar." };
}

/**
 * La marca que obliga a cambiar la contraseña al entrar (`/cambiar-contrasena`,
 * vía `proxy.ts`). Va en `app_metadata` y no en `user_metadata`: la primera
 * solo la escribe el servidor con la clave `service_role`; la segunda la
 * puede cambiar el propio usuario, y se quitaría la obligación él solo.
 *
 * Se pone en TODA contraseña temporal, del equipo y de los clientes.
 */
const DEBE_CAMBIAR = { app_metadata: { debe_cambiar_contrasena: true } };

type ClienteAdmin = NonNullable<ReturnType<typeof crearClienteAdmin>>;

/**
 * Crea la cuenta de alguien del equipo con una contraseña temporal, o
 * encuentra la que ya tiene su correo (p. ej. se registró como cliente): es la
 * misma persona, y esa contraseña la conoce ella.
 */
async function cuentaParaCorreo(
  admin: ClienteAdmin,
  correo: string,
  nombre: string,
): Promise<{ id: string; contrasena?: string; reutilizada: boolean } | { error: string }> {
  const contrasena = contrasenaTemporal();
  const creada = await admin.auth.admin.createUser({
    email: correo,
    password: contrasena,
    email_confirm: true,
    user_metadata: { nombre },
    ...DEBE_CAMBIAR,
  });
  if (creada.data.user) return { id: creada.data.user.id, contrasena, reutilizada: false };
  if (creada.error?.code !== "email_exists") {
    return { error: `No se pudo crear la cuenta: ${creada.error?.message}` };
  }
  for (let pagina = 1; pagina <= 20; pagina++) {
    const { data } = await admin.auth.admin.listUsers({ page: pagina, perPage: 200 });
    const id = data?.users.find((u) => u.email?.toLowerCase() === correo.toLowerCase())?.id;
    if (id) return { id, reutilizada: true };
    if (!data || data.users.length < 200) break;
  }
  return { error: "Ese correo ya tiene cuenta, pero no se encontró." };
}

const SIN_CLAVE_ADMIN =
  "Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor: sin ella no se pueden crear cuentas.";

/**
 * Da de alta a una persona en el equipo **con su cuenta**: crear el perfil y
 * la contraseña temporal es un solo paso (decisión del usuario, oct 2026). La
 * temporal se devuelve UNA vez para que Administración se la entregue en mano,
 * y la primera vez que entre tendrá que cambiarla.
 *
 * No hay invitación por correo: el correo gratuito de Supabase solo llega a
 * los miembros del proyecto de Supabase, no al personal del estudio.
 *
 * Orden: cuenta → fila de `equipo` → perfil. Si un paso falla, se deshacen
 * los anteriores: una cuenta sin perfil o una persona sin cuenta quedarían a
 * medias.
 */
export async function crearMiembro(datos: {
  nombre: string;
  correo: string;
  telefono: string;
  rol: string;
}): Promise<ResultadoEquipo> {
  const yo = await adminActual();
  if ("error" in yo) return { ok: false, error: yo.error };

  const nombre = nombrePropio(datos.nombre);
  const correo = datos.correo.trim().toLowerCase();
  if (nombre.length < 3) return { ok: false, error: "Falta el nombre." };
  if (!esCorreo(correo)) return { ok: false, campo: "correo", error: "Correo no válido." };
  if (datos.telefono && !esMovilCO(datos.telefono)) return { ok: false, error: "Teléfono no válido." };
  if (!esRol(datos.rol)) return { ok: false, error: "Rol no válido." };

  const supabase = await crearClienteServidor();
  // Antes de crear la cuenta: si el correo ya es del equipo, no hay nada que
  // deshacer.
  const { count: repetido } = await supabase
    .from("equipo")
    .select("id", { count: "exact", head: true })
    .eq("correo", correo);
  if (repetido) return { ok: false, campo: "correo", error: "Ya hay alguien del equipo con ese correo." };

  const admin = crearClienteAdmin();
  if (!admin) return { ok: false, error: SIN_CLAVE_ADMIN };

  const cuenta = await cuentaParaCorreo(admin, correo, nombre);
  if ("error" in cuenta) return { ok: false, error: cuenta.error };

  const deshacerCuenta = async () => {
    if (!cuenta.reutilizada) await admin.auth.admin.deleteUser(cuenta.id);
  };

  const fila = await supabase
    .from("equipo")
    .insert({ nombre, correo, telefono: datos.telefono || null, rol: datos.rol, cuenta_id: cuenta.id })
    .select("id")
    .single();
  if (fila.error) {
    await deshacerCuenta();
    if (fila.error.code === "23505") return { ok: false, campo: "correo", error: "Ya hay alguien del equipo con ese correo." };
    return { ok: false, error: `No se pudo guardar: ${fila.error.message}` };
  }

  const perfil = await supabase.from("perfiles").insert({ id: cuenta.id, nombre, rol: datos.rol });
  if (perfil.error) {
    await supabase.from("equipo").delete().eq("id", fila.data.id);
    await deshacerCuenta();
    return { ok: false, error: `No se pudo crear su perfil: ${perfil.error.message}` };
  }

  revalidatePath("/admin/usuarios");
  return cuenta.contrasena
    ? { ok: true, contrasena: cuenta.contrasena }
    : { ok: true, aviso: `${nombre} ya está en el equipo. Ese correo ya tenía cuenta: entra con su contraseña de siempre.` };
}

/**
 * Le da cuenta a un miembro que no la tiene (los dados de alta antes de oct
 * 2026, cuando la cuenta era un paso aparte). Devuelve la temporal.
 */
async function darCuentaAMiembro(
  supabase: Awaited<ReturnType<typeof crearClienteServidor>>,
  m: { id: string; nombre: string; correo: string; rol: RolEquipo },
): Promise<ResultadoEquipo> {
  const admin = crearClienteAdmin();
  if (!admin) return { ok: false, error: SIN_CLAVE_ADMIN };
  const cuenta = await cuentaParaCorreo(admin, m.correo, m.nombre);
  if ("error" in cuenta) return { ok: false, error: cuenta.error };

  const perfil = await supabase.from("perfiles").upsert({ id: cuenta.id, nombre: m.nombre, rol: m.rol });
  const enlace = perfil.error
    ? null
    : await supabase.from("equipo").update({ cuenta_id: cuenta.id }).eq("id", m.id);
  if (perfil.error || enlace?.error) {
    if (!cuenta.reutilizada) await admin.auth.admin.deleteUser(cuenta.id);
    else await supabase.from("perfiles").delete().eq("id", cuenta.id);
    return { ok: false, error: `No se pudo crear su cuenta: ${(perfil.error ?? enlace?.error)?.message}` };
  }
  return cuenta.contrasena
    ? { ok: true, contrasena: cuenta.contrasena }
    : { ok: true, aviso: "Ese correo ya tenía cuenta: entra con su contraseña de siempre." };
}

/**
 * Desactiva el perfil de alguien del equipo: deja de poder entrar al panel en
 * su siguiente clic (se borra su fila de `perfiles`, que es lo que miran el
 * layout y RLS) y sale del desplegable de instructoras (`activo`). La cuenta
 * se conserva: al reactivarla entra con la misma contraseña.
 *
 * ⚠️ Nadie se desactiva a sí mismo (desde el panel no se podría deshacer), y
 * el estudio nunca se queda sin Administración.
 */
export async function desactivarMiembro(equipoId: string): Promise<ResultadoEquipo> {
  const yo = await adminActual();
  if ("error" in yo) return { ok: false, error: yo.error };

  const supabase = await crearClienteServidor();
  const { data: m } = await supabase
    .from("equipo")
    .select("id, nombre, cuenta_id, rol")
    .eq("id", equipoId)
    .maybeSingle();
  if (!m) return { ok: false, error: "Esa persona no está en el equipo." };
  if (m.cuenta_id === yo.id) return { ok: false, error: "No puedes desactivar tu propio perfil." };

  if (m.rol === "Administración") {
    let otras = supabase
      .from("perfiles")
      .select("id", { count: "exact", head: true })
      .eq("rol", "Administración");
    if (m.cuenta_id) otras = otras.neq("id", m.cuenta_id);
    const { count } = await otras;
    if (!count) {
      return {
        ok: false,
        error: "Es la única cuenta de Administración: el estudio se quedaría sin nadie que gestione el panel.",
      };
    }
  }

  const { error } = await supabase.from("equipo").update({ activo: false }).eq("id", m.id);
  if (error) return { ok: false, error: `No se pudo desactivar: ${error.message}` };
  if (m.cuenta_id) {
    const perfil = await supabase.from("perfiles").delete().eq("id", m.cuenta_id);
    if (perfil.error) {
      await supabase.from("equipo").update({ activo: true }).eq("id", m.id);
      return { ok: false, error: `No se pudo desactivar: ${perfil.error.message}` };
    }
  }

  // Sus clases no se tocan (alguien tiene que decidir quién las da), pero se
  // dice cuántas quedan para que no se olviden.
  const { count: proximas } = await supabase
    .from("clases")
    .select("id", { count: "exact", head: true })
    // Como primera o como segunda instructora.
    .or(`instructora_id.eq.${m.id},instructora2_id.eq.${m.id}`)
    .eq("cancelada", false)
    .gte("fecha", hoyEnBogota());

  revalidatePath("/admin/usuarios");
  revalidatePath("/admin/clases");
  return {
    ok: true,
    aviso: proximas
      ? `Perfil de ${m.nombre} desactivado. Tiene ${proximas} ${proximas === 1 ? "clase próxima" : "clases próximas"}: asígnalas a otra instructora en Clases.`
      : `Perfil de ${m.nombre} desactivado.`,
  };
}

/** Vuelve a activar un perfil: entra con la contraseña que tenía. Si nunca
 *  tuvo cuenta, se le crea con una temporal. */
export async function reactivarMiembro(equipoId: string): Promise<ResultadoEquipo> {
  const yo = await adminActual();
  if ("error" in yo) return { ok: false, error: yo.error };

  const supabase = await crearClienteServidor();
  const { data: m } = await supabase
    .from("equipo")
    .select("id, nombre, correo, rol, cuenta_id")
    .eq("id", equipoId)
    .maybeSingle();
  if (!m) return { ok: false, error: "Esa persona no está en el equipo." };

  const { error } = await supabase.from("equipo").update({ activo: true }).eq("id", m.id);
  if (error) return { ok: false, error: `No se pudo reactivar: ${error.message}` };

  let r: ResultadoEquipo = { ok: true, aviso: `${m.nombre} vuelve a estar activa: entra con su contraseña de antes.` };
  if (m.cuenta_id) {
    const perfil = await supabase
      .from("perfiles")
      .upsert({ id: m.cuenta_id, nombre: m.nombre, rol: m.rol });
    if (perfil.error) r = { ok: false, error: `No se pudo reactivar: ${perfil.error.message}` };
  } else {
    r = await darCuentaAMiembro(supabase, m);
  }
  if (!r.ok) await supabase.from("equipo").update({ activo: false }).eq("id", m.id);

  revalidatePath("/admin/usuarios");
  revalidatePath("/admin/clases");
  return r;
}

/** Cambia la contraseña de alguien del equipo por una temporal nueva (la
 *  olvidó, o se teme que otra persona la conozca). Se devuelve UNA vez, y al
 *  entrar tendrá que cambiarla. Si nunca tuvo cuenta, se le crea. */
export async function nuevaContrasenaTemporal(equipoId: string): Promise<ResultadoEquipo> {
  const yo = await adminActual();
  if ("error" in yo) return { ok: false, error: yo.error };

  const supabase = await crearClienteServidor();
  const { data: m } = await supabase
    .from("equipo")
    .select("id, nombre, correo, rol, cuenta_id, activo")
    .eq("id", equipoId)
    .maybeSingle();
  if (!m) return { ok: false, error: "Esa persona no está en el equipo." };
  if (m.cuenta_id === yo.id) return { ok: false, error: "Tu contraseña se cambia en Configuración → Mi perfil." };
  if (!m.activo) return { ok: false, error: "Su perfil está desactivado: reactívalo primero." };

  if (!m.cuenta_id) {
    const r = await darCuentaAMiembro(supabase, m);
    revalidatePath("/admin/usuarios");
    return r;
  }

  const admin = crearClienteAdmin();
  if (!admin) return { ok: false, error: SIN_CLAVE_ADMIN };

  const contrasena = contrasenaTemporal();
  const { error } = await admin.auth.admin.updateUserById(m.cuenta_id, { password: contrasena, ...DEBE_CAMBIAR });
  if (error) return { ok: false, error: `No se pudo cambiar la contraseña: ${error.message}` };
  return { ok: true, contrasena };
}

/** Cambia el rol de alguien (puesto y permisos a la vez, función
 *  `cambiar_rol_equipo`). Nadie se cambia el suyo: se podría quitar a sí
 *  mismo el rol que le deja deshacerlo. */
export async function cambiarRol(equipoId: string, rol: string): Promise<ResultadoEquipo> {
  const yo = await adminActual();
  if ("error" in yo) return { ok: false, error: yo.error };
  if (!esRol(rol)) return { ok: false, error: "Rol no válido." };

  const supabase = await crearClienteServidor();
  const { data: m } = await supabase.from("equipo").select("cuenta_id").eq("id", equipoId).maybeSingle();
  if (m?.cuenta_id === yo.id) return { ok: false, error: "No puedes cambiarte el rol a ti misma." };

  const { error } = await supabase.rpc("cambiar_rol_equipo", { p_equipo: equipoId, p_rol: rol });
  if (error) {
    if (error.code === "P0001" || error.code === "P0002") return { ok: false, error: error.message };
    return { ok: false, error: `No se pudo cambiar el rol: ${error.message}` };
  }
  revalidatePath("/admin/usuarios");
  return { ok: true };
}

/**
 * Cambia la contraseña de quien tiene la sesión abierta.
 *
 * ⚠️ Pide la ACTUAL y la comprueba antes de cambiarla: con una sesión olvidada
 * abierta en el ordenador de recepción, cualquiera podría cambiarla y dejar
 * fuera a su dueña.
 */
export async function cambiarMiContrasena(actual: string, nueva: string): Promise<ResultadoEquipo> {
  if (nueva.length < 8) return { ok: false, error: "La contraseña nueva necesita al menos 8 caracteres." };
  if (nueva === actual) return { ok: false, error: "La contraseña nueva es igual a la actual." };

  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) return { ok: false, error: "Tu sesión caducó. Vuelve a entrar." };

  const comprobacion = await supabase.auth.signInWithPassword({
    email: data.user.email,
    password: actual,
  });
  if (comprobacion.error) return { ok: false, error: "La contraseña actual no es correcta." };

  const { error } = await supabase.auth.updateUser({ password: nueva });
  if (error) return { ok: false, error: `No se pudo cambiar: ${error.message}` };
  return { ok: true };
}

/* ======================================================================
   Agenda: clases y reservas
   ====================================================================== */

export type ResultadoClase =
  /** `resumen`: lo que pasó con una clase semanal («4 clases, hasta el 2 nov…»). */
  | { ok: true; resumen?: string }
  | { ok: false; error: string; campo?: "instructoraId" | "instructora2Id" | "cupos" | "horaInicio" | "hasta" };

const TIPOS_CLASE: TipoClase[] = ["Reformer", "Mat", "Privada"];
const esTipoClase = (v: string): v is TipoClase => (TIPOS_CLASE as string[]).includes(v);

/** Programar y apuntar gente es del mostrador; las instructoras consultan. */
async function soloMostrador(): Promise<string | null> {
  const usuario = await getUsuarioActual();
  return usuario?.rol === "Administración" || usuario?.rol === "Recepción"
    ? null
    : "Solo Administración y Recepción pueden cambiar la agenda.";
}

function revalidarAgenda() {
  revalidatePath("/admin/clases");
  // El dashboard enseña las reservas por día de la semana.
  revalidatePath("/admin");
  // La ficha del cliente enseña su saldo y sus próximas clases.
  revalidatePath("/admin/usuarios", "layout");
}

/**
 * Traduce los errores de la base a frases. Los que importan los produce la
 * PROPIA base, no la app: así valen igual para quien llame a la API sin pasar
 * por el formulario.
 */
function errorDeClase(e: { code?: string; message: string }): ResultadoClase {
  // 23P01 = violación de una restricción de exclusión. Desde nov 2026 solo
  // queda la de SALA: una instructora sí puede tener dos clases a la vez
  // (Reformer y Mat en las dos salas).
  if (e.code === "23P01") {
    return {
      ok: false,
      campo: "horaInicio",
      error: "Esa sala ya está ocupada a esa hora. Elige otra hora.",
    };
  }
  // 23514 = check: la segunda instructora es la misma que la primera.
  if (e.code === "23514" && e.message.includes("instructoras_distintas")) {
    return { ok: false, campo: "instructora2Id", error: "La segunda instructora tiene que ser otra persona." };
  }
  if (e.code === "P0001") return { ok: false, campo: "cupos", error: e.message };
  return { ok: false, error: `No se pudo guardar la clase: ${e.message}` };
}

/** Comprueba un borrador de clase. `null` si está bien. */
function errorDeBorrador(b: BorradorClase): ResultadoClase | null {
  if (!esTipoClase(b.tipo)) return { ok: false, error: "Tipo de clase no válido." };
  if (b.sala !== "Reformer" && b.sala !== "Mat") return { ok: false, error: "Sala no válida." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.fecha)) return { ok: false, error: "Fecha no válida." };
  if (!/^\d{2}:\d{2}$/.test(b.horaInicio)) return { ok: false, error: "Hora no válida." };
  if (!Number.isInteger(b.duracionMin) || b.duracionMin < 15 || b.duracionMin > 240)
    return { ok: false, error: "Duración no válida." };
  if (!UUID_VALIDO.test(b.instructoraId))
    return { ok: false, campo: "instructoraId", error: "Elige una instructora." };
  if (b.instructora2Id !== null && !UUID_VALIDO.test(b.instructora2Id))
    return { ok: false, campo: "instructora2Id", error: "Segunda instructora no válida." };
  if (b.instructora2Id === b.instructoraId)
    return { ok: false, campo: "instructora2Id", error: "La segunda instructora tiene que ser otra persona." };
  if (!Number.isInteger(b.cupos) || b.cupos <= 0)
    return { ok: false, campo: "cupos", error: "El aforo tiene que ser al menos 1." };
  // Programar en el pasado no tiene sentido; editar una clase que ya pasó,
  // tampoco (la pantalla ni siquiera ofrece el botón).
  if (b.fecha < hoyEnBogota()) return { ok: false, error: "La fecha ya pasó." };
  return null;
}

/** «4 clases», «1 clase». */
const clases_ = (n: number) => `${n} ${n === 1 ? "clase" : "clases"}`;

/**
 * Crea una clase (`id` nulo) o guarda los cambios de UNA clase.
 *
 * Con `hasta`, la clase nueva se repite cada semana (mismo día, hora y sala)
 * desde su fecha hasta ese día: lo hace `crear_clase_semanal` en la base, que
 * crea TODAS sus clases al momento y dice cuántas semanas no se pudieron (sala
 * ocupada). Una privada no se repite.
 *
 * La sala ocupada la comprueba el formulario EN VIVO (para avisar antes de
 * pulsar) y lo impide la BASE (restricción de exclusión): el formulario evita
 * el error de quien lo usa, la base el de cualquiera. ⚠️ Desde nov 2026 NO
 * hay choque de instructora: la misma persona puede dar Reformer y Mat a la
 * vez, y una clase puede llevar dos (`instructora2Id`).
 */
export async function guardarClase(
  id: string | null,
  b: BorradorClase,
  /** Último día de la serie: si llega, la clase se repite cada semana. */
  hasta: string | null = null,
): Promise<ResultadoClase> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };
  const invalido = errorDeBorrador(b);
  if (invalido) return invalido;

  // Hoy, una hora que ya pasó no se programa: la clase nacería «Finalizada»
  // y ningún cliente la vería. Al editar solo cuenta si cambian el día o la
  // hora (una clase en curso puede cambiar sus cupos). El formulario lo avisa
  // en vivo; esto es para quien llame a la acción sin él.
  if (b.fecha === hoyEnBogota() && b.horaInicio < horaEnBogota()) {
    let cambia = true;
    if (id) {
      const supabase = await crearClienteServidor();
      const { data } = await supabase.from("clases").select("fecha, hora_inicio").eq("id", id).maybeSingle();
      cambia = !data || data.fecha !== b.fecha || data.hora_inicio.slice(0, 5) !== b.horaInicio;
    }
    if (cambia)
      return {
        ok: false,
        campo: "horaInicio",
        error: `Las ${b.horaInicio} de hoy ya pasaron. Elige una hora más tarde u otro día.`,
      };
  }

  if (hasta && !id) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(hasta)) return { ok: false, campo: "hasta", error: "Fecha de fin no válida." };
    if (b.tipo === "Privada") return { ok: false, error: "Una clase privada no se repite: prográmala día a día." };
    const supabase = await crearClienteServidor();
    const { data, error } = await supabase.rpc("crear_clase_semanal", {
      p_fecha: b.fecha,
      p_hora: b.horaInicio,
      p_sala: b.tipo,
      p_duracion: b.duracionMin,
      p_instructora: b.instructoraId,
      p_instructora2: b.instructora2Id,
      p_cupos: b.cupos,
      p_hasta: hasta,
    });
    if (error) {
      if (error.code === "P0001")
        return {
          ok: false,
          campo: /fin|año/.test(error.message)
            ? "hasta"
            : /segunda instructora/i.test(error.message)
              ? "instructora2Id"
              : "horaInicio",
          error: error.message,
        };
      return errorDeClase(error);
    }
    const r = data as { creadas: number; saltadas: number; hasta: string | null };
    revalidarAgenda();
    return {
      ok: true,
      resumen:
        `${clases_(r.creadas)} en la agenda` +
        (r.hasta ? `, la última el ${fechaCorta(r.hasta)}` : "") +
        (r.saltadas > 0
          ? `. ${r.saltadas === 1 ? "Una semana no se pudo" : `${r.saltadas} semanas no se pudieron`}: la sala ya estaba ocupada o el estudio cierra ese día`
          : "") +
        ".",
    };
  }

  const fila = {
    tipo: b.tipo,
    // La base la fuerza para Reformer y Mat; solo cuenta en una privada.
    sala: b.sala,
    fecha: b.fecha,
    hora_inicio: b.horaInicio,
    duracion_min: b.duracionMin,
    instructora_id: b.instructoraId,
    instructora2_id: b.instructora2Id,
    cupos: b.cupos,
  };
  const supabase = await crearClienteServidor();
  const { error } = id
    ? await supabase.from("clases").update(fila).eq("id", id)
    : await supabase.from("clases").insert(fila);
  if (error) return errorDeClase(error);

  revalidarAgenda();
  return { ok: true };
}

/**
 * Cancela una clase: se queda en la agenda marcada «Cancelada», con sus
 * reservas, porque hay personas a las que avisar (el sistema no manda
 * mensajes todavía; hay que llamarlas).
 */
export async function cancelarClase(id: string): Promise<ResultadoClase> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("clases").update({ cancelada: true }).eq("id", id);
  if (error) return { ok: false, error: `No se pudo cancelar: ${error.message}` };
  revalidarAgenda();
  return { ok: true };
}

/**
 * Borra una clase. Solo si NADIE la reservó: con reservas, la base lo impide
 * (`reservas.clase_id ... on delete restrict`) y lo que toca es cancelarla.
 */
export async function eliminarClase(id: string): Promise<ResultadoClase> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };

  const supabase = await crearClienteServidor();
  const { error, count } = await supabase.from("clases").delete({ count: "exact" }).eq("id", id);
  if (error) {
    if (error.code === "23503") {
      return { ok: false, error: "Alguien la reservó mientras tanto: cancélala en vez de eliminarla." };
    }
    return { ok: false, error: `No se pudo eliminar: ${error.message}` };
  }
  if (count === 0) return { ok: false, error: "La clase ya no existe." };
  revalidarAgenda();
  return { ok: true };
}

/**
 * Apunta a un cliente a una clase. Hoy lo hace el mostrador; con el paso 10
 * lo harán también los propios clientes.
 *
 * El aforo lo vigila la BASE (trigger `reservas_respetan_aforo`, que bloquea
 * la clase mientras cuenta): dos recepcionistas apuntando a la vez al último
 * cupo no pueden colar a las dos personas.
 */
export async function reservar(claseId: string, clienteId: string): Promise<ResultadoClase> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(claseId) || !UUID_VALIDO.test(clienteId))
    return { ok: false, error: "Clase o cliente no válido." };

  const supabase = await crearClienteServidor();
  const { data: clase } = await supabase
    .from("clases")
    .select("fecha, cancelada")
    .eq("id", claseId)
    .maybeSingle();
  if (!clase) return { ok: false, error: "La clase ya no existe." };
  if (clase.cancelada) return { ok: false, error: "La clase está cancelada." };
  if (clase.fecha < hoyEnBogota()) return { ok: false, error: "La clase ya pasó." };

  const { error } = await supabase.from("reservas").insert({ clase_id: claseId, cliente_id: clienteId });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Ya estaba apuntada a esta clase." };
    if (error.code === "P0001") return { ok: false, error: error.message };
    return { ok: false, error: `No se pudo reservar: ${error.message}` };
  }
  revalidarAgenda();
  return { ok: true };
}

/**
 * Cuántas clases le quedan a cada cliente para el día y la modalidad de una
 * clase (`disponibles_para`). La pide el buscador de «Apuntar a» al abrirse:
 * así recepción ve «le quedan 2 de Mat» antes de pulsar, y no después del
 * error. Una privada no descuenta: devuelve `null`.
 */
export async function disponiblesParaClase(
  claseId: string,
): Promise<{ ok: true; disponibles: Record<string, number> | null } | { ok: false; error: string }> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(claseId)) return { ok: false, error: "Clase no válida." };

  const supabase = await crearClienteServidor();
  const { data: clase } = await supabase.from("clases").select("fecha, tipo").eq("id", claseId).maybeSingle();
  if (!clase) return { ok: false, error: "La clase ya no existe." };
  if (clase.tipo === "Privada") return { ok: true, disponibles: null };

  const { data, error } = await supabase.rpc("disponibles_para", { p_fecha: clase.fecha, p_tipo: clase.tipo });
  if (error) return { ok: false, error: `No se pudo leer el saldo: ${error.message}` };
  return { ok: true, disponibles: Object.fromEntries(data.map((d) => [d.cliente_id, d.disponibles])) };
}

/**
 * Apunta a alguien a la lista de espera de una clase llena (recepción). Al
 * liberarse un cupo entra solo el primero que tenga clases en su plan
 * (`promover_lista_espera`).
 */
export async function apuntarListaEspera(claseId: string, clienteId: string): Promise<ResultadoClase> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(claseId) || !UUID_VALIDO.test(clienteId))
    return { ok: false, error: "Clase o cliente no válido." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("lista_espera").insert({ clase_id: claseId, cliente_id: clienteId });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Ya estaba en la lista de espera." };
    return { ok: false, error: `No se pudo apuntar a la lista: ${error.message}` };
  }
  revalidarAgenda();
  return { ok: true };
}

export async function quitarDeListaEspera(id: string): Promise<ResultadoClase> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(id)) return { ok: false, error: "No válido." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("lista_espera").delete().eq("id", id);
  if (error) return { ok: false, error: `No se pudo quitar de la lista: ${error.message}` };
  revalidarAgenda();
  return { ok: true };
}

/** Mueve a alguien de una clase a otra en una transacción (`mover_reserva`). */
export async function moverReserva(reservaId: string, claseId: string): Promise<ResultadoClase> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(reservaId) || !UUID_VALIDO.test(claseId)) return { ok: false, error: "No válido." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("mover_reserva", { p_reserva: reservaId, p_clase: claseId });
  if (error) {
    if (error.code === "P0001" || error.code === "42501") return { ok: false, error: error.message };
    return { ok: false, error: `No se pudo mover: ${error.message}` };
  }
  revalidarAgenda();
  return { ok: true };
}

/** Quita una reserva y libera el cupo. */
export async function quitarReserva(reservaId: string): Promise<ResultadoClase> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };

  const supabase = await crearClienteServidor();
  const { error, count } = await supabase.from("reservas").delete({ count: "exact" }).eq("id", reservaId);
  if (error) return { ok: false, error: `No se pudo quitar la reserva: ${error.message}` };
  if (count === 0) return { ok: false, error: "Esa reserva ya no existe." };
  revalidarAgenda();
  return { ok: true };
}

/**
 * Vino sin reservar (dic 2026): se apunta a una clase YA EMPEZADA, sale
 * «Asistió» y se le descuenta del plan, todo en `vino_sin_reservar`. El
 * descuento lo hace el trigger de siempre; sin saldo, la base lo frena. El
 * aforo no: la persona ya estuvo en la clase.
 */
export async function vinoSinReservar(claseId: string, clienteId: string): Promise<ResultadoClase> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(claseId) || !UUID_VALIDO.test(clienteId))
    return { ok: false, error: "Clase o cliente no válido." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("vino_sin_reservar", { p_clase: claseId, p_cliente: clienteId });
  if (error) {
    if (["P0001", "P0002", "42501"].includes(error.code)) return { ok: false, error: error.message };
    return { ok: false, error: `No se pudo descontar la clase: ${error.message}` };
  }
  revalidarAgenda();
  revalidatePath("/admin/usuarios", "layout");
  return { ok: true };
}

/**
 * Marca «Asistió» / «No vino» en varias reservas de una clase (o las desmarca,
 * con `null`). Una sola acción para una reserva o para «el resto vinieron».
 *
 * ⚠️ El permiso NO se comprueba aquí con el rol: también marca la instructora
 * de ESA clase, y eso solo lo sabe la base. `marcar_asistencia` lo decide
 * (mostrador o instructora de la clase; clase empezada y no cancelada) y aquí
 * solo se traduce su respuesta.
 *
 * No toca el saldo: la clase se descontó al reservar, y faltar no la devuelve.
 */
export async function marcarAsistencia(
  reservaIds: string[],
  asistencia: Asistencia | null,
): Promise<ResultadoClase> {
  if (!(await getUsuarioActual())) return { ok: false, error: "Tu sesión se cerró: vuelve a entrar." };
  if (asistencia !== null && asistencia !== "Asistió" && asistencia !== "No vino")
    return { ok: false, error: "Valor de asistencia no válido." };
  if (reservaIds.length === 0 || reservaIds.length > 100 || !reservaIds.every((id) => UUID_VALIDO.test(id)))
    return { ok: false, error: "Reserva no válida." };

  const supabase = await crearClienteServidor();
  for (const id of reservaIds) {
    const { error } = await supabase.rpc("marcar_asistencia", {
      p_reserva: id,
      // El tipo generado no admite null, pero la función sí: es «desmarcar».
      p_asistencia: asistencia as Asistencia,
    });
    if (error) {
      if (error.code === "42501" || error.code === "P0001" || error.code === "P0002")
        return { ok: false, error: error.message };
      return { ok: false, error: `No se pudo marcar la asistencia: ${error.message}` };
    }
  }
  revalidarAgenda();
  // «Asistió» mueve la última asistencia, y con ella el estado «Inactiva».
  revalidatePath("/admin/usuarios", "layout");
  return { ok: true };
}

/* ======================================================================
   Configuración (solo Administración; RLS lo vuelve a impedir)
   ====================================================================== */

async function soloAdminConfig(): Promise<string | null> {
  const usuario = await getUsuarioActual();
  return usuario?.rol === "Administración" ? null : "Solo Administración cambia la configuración.";
}

function revalidarConfiguracion() {
  revalidatePath("/admin/configuracion");
  revalidatePath("/admin/clases", "layout");
  revalidatePath("/mi-cuenta");
}

type ResultadoConfig = { ok: true; aviso?: string } | { ok: false; error: string };

/** Semanas de agenda por delante y horas mínimas para cancelar. */
export async function guardarAjustes(semanas: number, horas: number): Promise<ResultadoConfig> {
  const prohibido = await soloAdminConfig();
  if (prohibido) return { ok: false, error: prohibido };
  if (!Number.isInteger(semanas) || semanas < 1 || semanas > 12)
    return { ok: false, error: "Las semanas van de 1 a 12." };
  if (!Number.isInteger(horas) || horas < 0 || horas > 72)
    return { ok: false, error: "Las horas van de 0 a 72." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase
    .from("ajustes")
    .update({ semanas_por_delante: semanas, horas_para_cancelar: horas })
    .eq("id", true);
  if (error) return { ok: false, error: `No se pudo guardar: ${error.message}` };
  // Si se alargó la agenda, que se rellene ya y no mañana.
  const { error: errorAgenda } = await supabase.rpc("extender_agenda");
  revalidarConfiguracion();
  return errorAgenda
    ? { ok: true, aviso: `La agenda se rellenará esta noche (ahora no se pudo: ${errorAgenda.message}).` }
    : { ok: true };
}

/** La meta de clientes activos que enseña el dashboard. */
export async function guardarMeta(meta: number): Promise<ResultadoConfig> {
  const prohibido = await soloAdminConfig();
  if (prohibido) return { ok: false, error: prohibido };
  if (!Number.isInteger(meta) || meta < 1 || meta > 10000)
    return { ok: false, error: "La meta va de 1 a 10.000 clientes." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("ajustes").update({ meta_clientes: meta }).eq("id", true);
  if (error) return { ok: false, error: `No se pudo guardar la meta: ${error.message}` };
  revalidatePath("/admin/configuracion");
  revalidatePath("/admin");
  return { ok: true };
}

/** Aforo de una sala. Sus próximas clases con el aforo de la sala lo siguen. */
export async function guardarAforoSala(sala: string, capacidad: number): Promise<ResultadoConfig> {
  const prohibido = await soloAdminConfig();
  if (prohibido) return { ok: false, error: prohibido };
  if (sala !== "Reformer" && sala !== "Mat") return { ok: false, error: "Sala no válida." };
  if (!Number.isInteger(capacidad) || capacidad < 1 || capacidad > 50)
    return { ok: false, error: "El aforo va de 1 a 50." };

  const supabase = await crearClienteServidor();
  const { error, count } = await supabase
    .from("salas")
    .update({ capacidad }, { count: "exact" })
    .eq("id", sala);
  if (error) return { ok: false, error: `No se pudo guardar el aforo: ${error.message}` };
  if (count === 0) return { ok: false, error: "Esa sala no existe." };

  // Al bajarlo, las clases con más gente apuntada se quedan como estaban.
  const { count: grandes } = await supabase
    .from("clases")
    .select("id", { count: "exact", head: true })
    .eq("sala", sala)
    .eq("cancelada", false)
    .gte("fecha", hoyEnBogota())
    .gt("cupos", capacidad);
  revalidarConfiguracion();
  return grandes
    ? {
        ok: true,
        aviso: `${grandes} ${grandes === 1 ? "clase próxima tiene" : "clases próximas tienen"} más cupos que el aforo nuevo (por la gente ya apuntada o porque se pusieron a mano): revísalas en la agenda.`,
      }
    : { ok: true };
}

/** Cierra un día: la agenda quita sus clases sin reservas y no crea más. */
export async function cerrarDia(fecha: string, motivo: string): Promise<ResultadoConfig> {
  const prohibido = await soloAdminConfig();
  if (prohibido) return { ok: false, error: prohibido };
  const texto = motivo.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { ok: false, error: "Elige el día." };
  if (fecha < hoyEnBogota()) return { ok: false, error: "Ese día ya pasó." };
  if (!texto || texto.length > 80) return { ok: false, error: "Escribe el motivo (hasta 80 letras)." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("dias_cerrados").insert({ fecha, motivo: texto });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Ese día ya está cerrado." };
    return { ok: false, error: `No se pudo cerrar el día: ${error.message}` };
  }
  const { count } = await supabase
    .from("clases")
    .select("id", { count: "exact", head: true })
    .eq("fecha", fecha)
    .eq("cancelada", false);
  revalidarConfiguracion();
  return count
    ? {
        ok: true,
        aviso: `${count} ${count === 1 ? "clase de ese día tenía" : "clases de ese día tenían"} reservas y se ${count === 1 ? "queda" : "quedan"}: cancélalas en la agenda y avisa a quienes reservaron.`,
      }
    : { ok: true };
}

/** Vuelve a abrir un día cerrado: la agenda recupera sus clases del horario. */
export async function abrirDia(fecha: string): Promise<ResultadoConfig> {
  const prohibido = await soloAdminConfig();
  if (prohibido) return { ok: false, error: prohibido };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { ok: false, error: "Día no válido." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("dias_cerrados").delete().eq("fecha", fecha);
  if (error) return { ok: false, error: `No se pudo abrir el día: ${error.message}` };
  revalidarConfiguracion();
  return { ok: true };
}

/* ======================================================================
   Campañas de descuento por tramos (solo Administración)
   ====================================================================== */

export type ResultadoCampana =
  | { ok: true }
  | { ok: false; error: string; campo?: CampoCampana };

function revalidarCampana() {
  // La campaña cambia el cobro (ficha), Configuración y, más adelante, el
  // dashboard y la web: todo el panel.
  revalidatePath("/admin", "layout");
  revalidatePath("/mi-cuenta", "layout");
  revalidatePath("/");
}

/**
 * Crea (`id` null) o edita una campaña con sus tramos, en una transacción
 * (`guardar_campana`). Mismas reglas que el formulario (`erroresCampana`);
 * la base vuelve a impedir fechas al revés y dos campañas a la vez.
 */
export async function guardarCampana(id: string | null, b: BorradorCampana): Promise<ResultadoCampana> {
  const prohibido = await soloAdminConfig();
  if (prohibido) return { ok: false, error: prohibido };
  if (id !== null && !UUID_VALIDO.test(id)) return { ok: false, error: "Campaña no válida." };

  const supabase = await crearClienteServidor();
  // Los planes que se venden hoy: para no dejar una campaña sin ningún plan
  // dentro, y para no guardar ids que no existen.
  const { data: aLaVenta, error: errorPlanes } = await supabase.from("planes").select("id").eq("se_vende", true);
  if (errorPlanes) return { ok: false, error: `No se pudieron leer los planes: ${errorPlanes.message}` };
  const idsALaVenta = aLaVenta.map((p) => p.id);
  const excluidos = [...new Set(b.excluidos)].filter((x) => UUID_VALIDO.test(x));

  const errores = erroresCampana({ ...b, excluidos }, hoyEnBogota(), id === null, idsALaVenta);
  const primero = (Object.keys(errores) as CampoCampana[])[0];
  if (primero) return { ok: false, error: errores[primero]!, campo: primero };

  const { error } = await supabase.rpc("guardar_campana", {
    p_id: id,
    p_nombre: b.nombre.trim(),
    p_desde: b.desde,
    p_hasta: b.hasta,
    p_inicio: b.inicio === "" ? null : b.inicio,
    p_tramos: b.tramos.map((t) => ({ cupos: t.cupos, pct: t.pct })),
    p_excluidos: excluidos,
  });
  if (error) {
    if (error.code === "23P01")
      return {
        ok: false,
        error: "Ya hay otra campaña en esas fechas: cambia las fechas o edita esa.",
        campo: "desde",
      };
    if (error.code === "P0001" || error.code === "P0002" || error.code === "42501")
      return { ok: false, error: error.message };
    if (error.code === "23514") return { ok: false, error: "Revisa las fechas y los tramos." };
    return { ok: false, error: `No se pudo guardar la campaña: ${error.message}` };
  }
  revalidarCampana();
  return { ok: true };
}

/**
 * Termina una campaña HOY: desde ahora se cobra precio normal. Lo vendido se
 * queda como está.
 *
 * ⚠️ Se marca `cerrada` (deja de aplicarse y de ocupar sus fechas) y su
 * último día pasa a ayer, o a su primer día si empezó hoy. Antes se movían
 * las dos fechas a ayer, y una campaña que empezó hoy acababa encima de la
 * anterior: la base lo rechazaba («campanas_sin_solapes»).
 */
export async function terminarCampana(id: string): Promise<ResultadoCampana> {
  const prohibido = await soloAdminConfig();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(id)) return { ok: false, error: "Campaña no válida." };

  const supabase = await crearClienteServidor();
  const { data: c, error: errorLeer } = await supabase
    .from("campanas")
    .select("desde, hasta, cerrada")
    .eq("id", id)
    .maybeSingle();
  if (errorLeer) return { ok: false, error: `No se pudo leer la campaña: ${errorLeer.message}` };
  if (!c) return { ok: false, error: "Esa campaña ya no existe." };

  const ayer = sumarDias(hoyEnBogota(), -1);
  if (c.cerrada || c.hasta <= ayer) return { ok: false, error: "Esa campaña ya había terminado." };
  // El último día que estuvo viva: ayer, o el primero si empezó hoy.
  const hasta = c.desde > ayer ? c.desde : ayer;
  const { error } = await supabase.from("campanas").update({ cerrada: true, hasta }).eq("id", id);
  if (error) return { ok: false, error: `No se pudo terminar la campaña: ${error.message}` };
  revalidarCampana();
  return { ok: true };
}

/** Borra una campaña que no vendió nada. Con ventas, se termina (la base no
 *  deja borrarla: las membresías la necesitan para su historia). */
export async function eliminarCampana(id: string): Promise<ResultadoCampana> {
  const prohibido = await soloAdminConfig();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(id)) return { ok: false, error: "Campaña no válida." };

  const supabase = await crearClienteServidor();
  const { error, count } = await supabase.from("campanas").delete({ count: "exact" }).eq("id", id);
  if (error) {
    if (error.code === "23503")
      return { ok: false, error: "Ya vendió membresías con descuento: termínala en vez de borrarla." };
    return { ok: false, error: `No se pudo borrar la campaña: ${error.message}` };
  }
  if (count === 0) return { ok: false, error: "Esa campaña ya no existe." };
  revalidarCampana();
  return { ok: true };
}

/* ======================================================================
   Clases semanales («todos los lunes a las 07:00»)
   ====================================================================== */

/**
 * Cambia quién da, cuánto dura, cuántos caben y HASTA CUÁNDO llega una serie,
 * en todas sus próximas clases. Día, hora y sala no: eso es otra serie (se
 * quita esta y se crea la nueva). Alargarla crea las clases nuevas al momento;
 * acortarla quita las que sobran (las reservadas quedan canceladas). Las que
 * no admiten el cambio se quedan como estaban y el resumen lo dice.
 */
export async function editarClaseSemanal(
  franjaId: string,
  b: BorradorClase,
  hasta: string,
): Promise<ResultadoClase> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(franjaId)) return { ok: false, error: "Clase semanal no válida." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(hasta)) return { ok: false, campo: "hasta", error: "Fecha de fin no válida." };
  const invalido = errorDeBorrador(b);
  if (invalido) return invalido;

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("editar_clase_semanal", {
    p_franja: franjaId,
    p_instructora: b.instructoraId,
    p_instructora2: b.instructora2Id,
    p_duracion: b.duracionMin,
    p_cupos: b.cupos,
    p_hasta: hasta,
  });
  if (error) {
    if (error.code === "P0001" && /fin|año/.test(error.message))
      return { ok: false, campo: "hasta", error: error.message };
    if (error.code === "P0001" && /segunda instructora/i.test(error.message))
      return { ok: false, campo: "instructora2Id", error: error.message };
    return { ok: false, error: error.message };
  }
  const r = data as {
    cambiadas: number;
    sin_cambiar: number;
    creadas: number;
    quitadas: number;
    canceladas: number;
    hasta: string | null;
  };
  revalidarAgenda();
  const partes = [`${clases_(r.cambiadas)} al día`];
  if (r.creadas > 0) partes.push(`${clases_(r.creadas)} ${r.creadas === 1 ? "nueva" : "nuevas"}`);
  if (r.quitadas > 0) partes.push(`${clases_(r.quitadas)} ${r.quitadas === 1 ? "quitada" : "quitadas"}`);
  if (r.canceladas > 0)
    partes.push(`${clases_(r.canceladas)} con reservas ${r.canceladas === 1 ? "cancelada" : "canceladas"} (avisa a esas personas)`);
  return {
    ok: true,
    resumen:
      partes.join(", ") +
      (r.hasta ? `. La última, el ${fechaCorta(r.hasta)}` : "") +
      (r.sin_cambiar > 0
        ? `. ${clases_(r.sin_cambiar)} no se ${r.sin_cambiar === 1 ? "pudo" : "pudieron"} cambiar (hay más reservas que cupos): ${r.sin_cambiar === 1 ? "se queda" : "se quedan"} como ${r.sin_cambiar === 1 ? "estaba" : "estaban"}`
        : ""),
  };
}

/**
 * Deja de repetir una clase: borra las próximas que nadie reservó y cancela
 * las que tienen gente (se quedan «Canceladas» para saber a quién avisar).
 */
export async function quitarClaseSemanal(franjaId: string): Promise<ResultadoClase> {
  const prohibido = await soloMostrador();
  if (prohibido) return { ok: false, error: prohibido };
  if (!UUID_VALIDO.test(franjaId)) return { ok: false, error: "Clase semanal no válida." };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("quitar_clase_semanal", { p_franja: franjaId });
  if (error) return { ok: false, error: error.message };
  const r = data as { borradas: number; canceladas: number };
  revalidarAgenda();
  return {
    ok: true,
    resumen:
      `${clases_(r.borradas)} ${r.borradas === 1 ? "quitada" : "quitadas"} de la agenda` +
      (r.canceladas > 0
        ? `. ${clases_(r.canceladas)} con reservas ${r.canceladas === 1 ? "quedó cancelada" : "quedaron canceladas"}: avisa a esas personas`
        : ""),
  };
}

/* ======================================================================
   Acceso a la web de un cliente que ya existe
   ====================================================================== */

/**
 * Le da acceso a `/mi-cuenta` a un cliente que dio de alta recepción, con una
 * contraseña temporal que se enseña UNA vez (mismo mecanismo que el equipo).
 * Si ya tenía cuenta, le genera otra contraseña temporal (la olvidó). La
 * primera vez que entre con ella tendrá que elegir la suya.
 *
 * ⚠️ Es el ÚNICO camino para que un cliente que ya existe entre a la web: el
 * registro libre no enlaza una cédula existente a una cuenta nueva, porque sin
 * verificar el correo cualquiera podría quedarse con la ficha de otro.
 * Recepción, en cambio, tiene a la persona delante.
 *
 * Usa el mismo correo de la ficha como usuario: sin correo no se puede.
 */
export async function accesoWebCliente(clienteId: string): Promise<ResultadoEquipo> {
  const usuario = await getUsuarioActual();
  if (usuario?.rol !== "Administración" && usuario?.rol !== "Recepción") {
    return { ok: false, error: "Solo Administración y Recepción pueden dar acceso a la web." };
  }
  if (!UUID_VALIDO.test(clienteId)) return { ok: false, error: "Cliente no válido." };

  const admin = crearClienteAdmin();
  if (!admin) return { ok: false, error: "Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor." };

  const supabase = await crearClienteServidor();
  const { data: c } = await supabase
    .from("clientes")
    .select("id, nombre, correo, cuenta_id")
    .eq("id", clienteId)
    .maybeSingle();
  if (!c) return { ok: false, error: "Ese cliente no existe." };

  const contrasena = contrasenaTemporal();

  if (c.cuenta_id) {
    const { error } = await admin.auth.admin.updateUserById(c.cuenta_id, { password: contrasena, ...DEBE_CAMBIAR });
    if (error) return { ok: false, error: `No se pudo cambiar la contraseña: ${error.message}` };
    return { ok: true, contrasena };
  }

  if (!c.correo) {
    return { ok: false, error: "Su ficha no tiene correo, y el correo es su usuario. Añádeselo antes." };
  }

  const creada = await admin.auth.admin.createUser({
    email: c.correo,
    password: contrasena,
    email_confirm: true,
    user_metadata: { nombre: c.nombre },
    ...DEBE_CAMBIAR,
  });
  if (creada.error || !creada.data.user) {
    // Ese correo ya es una cuenta (de otra ficha, o del equipo): no se enlaza
    // a ciegas.
    if (creada.error?.code === "email_exists") {
      return { ok: false, error: "Ese correo ya tiene una cuenta. Revisa que la ficha tenga el correo correcto." };
    }
    return { ok: false, error: `No se pudo crear la cuenta: ${creada.error?.message}` };
  }

  const { error } = await supabase
    .from("clientes")
    .update({ cuenta_id: creada.data.user.id })
    .eq("id", c.id);
  if (error) {
    await admin.auth.admin.deleteUser(creada.data.user.id);
    return { ok: false, error: `No se pudo dar acceso: ${error.message}` };
  }

  revalidatePath(`/admin/usuarios/${c.id}`);
  return { ok: true, contrasena };
}

/**
 * Lo que pregunta la campana cada minuto: cuántos movimientos de reservas no
 * se han visto. Solo lectura; RLS decide qué cuenta para cada rol.
 */
export async function contarActividadSinVer(): Promise<number> {
  return getActividadSinVer();
}

/** Lo que pinta el panel de Actividad al abrirse desde la campana. */
export type DatosActividad = {
  avisos: AvisoReserva[];
  /** La marca de lo visto ANTERIOR a esta apertura: lo posterior es «Nuevo». */
  vistoHasta: string;
  ahora: string;
  hoy: string;
  /** El nombre lleva a la ficha solo para el mostrador. */
  verFichas: boolean;
  dias: number;
};

/**
 * Abrir el panel de Actividad (dic 2026; antes era una página): lee los
 * movimientos y MARCA LO VISTO, como hacía la página al cargarse. RLS decide
 * qué ve cada rol (la instructora, solo lo de sus clases).
 */
export async function leerActividad(): Promise<{ ok: true; datos: DatosActividad } | { ok: false; error: string }> {
  const usuario = await getUsuarioActual();
  if (!usuario) return { ok: false, error: "Tu sesión caducó. Vuelve a entrar." };
  try {
    const { avisos, vistoHasta } = await getActividad();
    return {
      ok: true,
      datos: {
        avisos,
        vistoHasta,
        ahora: new Date().toISOString(),
        hoy: hoyEnBogota(),
        verFichas: usuario.rol !== "Instructora",
        dias: DIAS_ACTIVIDAD,
      },
    };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "No se pudo cargar la actividad. Inténtalo de nuevo." };
  }
}
