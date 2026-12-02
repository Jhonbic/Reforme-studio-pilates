/**
 * Tipos de dominio del panel administrativo.
 *
 * Son la frontera entre la UI y los datos: hoy los sirve `mock.ts` con datos
 * de ejemplo, mañana los servirá la base de datos. Mientras estos tipos no
 * cambien, la interfaz no se entera de dónde vienen.
 *
 * Todos los importes van en **pesos colombianos (COP), en unidades enteras**
 * (no centavos): 250000 = $250.000.
 */

/** Métodos de cobro reales del estudio. Nequi y las transferencias bancarias
 *  pesan mucho en Colombia, por eso van separadas de "tarjeta". */
export type MetodoPago = "Efectivo" | "Nequi" | "Daviplata" | "Transferencia" | "Tarjeta" | "Otro";

/** Modalidades que vende el estudio. Máximo 4: es también el límite de series
 *  que admite la paleta de gráficos. */
export type TipoPlan =
  | "Mensual"
  | "Trimestral"
  | "Pack 10 clases"
  | "Clase suelta";

/** Ingresos sin cliente (tabla `ingresos`, dic 2026). */
export type CategoriaIngreso = "Clase suelta" | "Otro";

/** Alguien que va a pagar y todavía no ha pagado (apunte suelto, sin cliente). */
export type CuentaPorCobrar = {
  id: string;
  nombre: string;
  categoria: CategoriaIngreso;
  detalle: string | null;
  importe: number;
  /** Cuándo se anotó. */
  anotado: string;
  /** El día en que dijo que pagaría; `null` si no lo dijo. */
  pagaraEl: string | null;
};

export type CategoriaGasto =
  | "Arriendo"
  | "Nómina"
  | "Servicios"
  | "Mantenimiento"
  | "Marketing";

/**
 * Estado de la membresía de un cliente. Es **un solo estado por cliente**, no
 * una combinación: los cuatro son excluyentes y suman el total de la base.
 *
 * - `Activa`     — al día, le quedan más de 15 días.
 * - `Por vencer` — vence dentro de 15 días. Sigue contando como cliente activo.
 * - `Vencida`    — caducó y no ha renovado: es la cartera vencida.
 * - `Inactiva`   — sin reservar desde hace más de 30 días.
 *
 * De aquí salen dos cifras del dashboard: **clientes activos** = `Activa` +
 * `Por vencer`, y **inactivos 30d** = `Inactiva`.
 */
export type EstadoMembresia =
  | "Activa"
  | "Por vencer"
  | "Vencida"
  | "Inactiva"
  /** Dado de alta y sin ninguna membresía todavía: el alta no pregunta por
   *  el plan. Ni plan, ni vencimiento, ni importe. */
  | "Sin plan"
  /** Se fue del estudio: gana a cualquier otro estado. No reserva ni compra
   *  plan hasta que se le reactive. Su historia se conserva. */
  | "De baja";

/**
 * Una persona que entrena en el estudio.
 *
 * Las fechas van en ISO corto (`"2026-07-25"`) y **no en `Date`**: los objetos
 * `Date` no cruzan la frontera servidor→cliente de React, y una cadena ISO se
 * ordena igual de bien alfabéticamente que cronológicamente.
 */
export type Cliente = {
  id: string;
  nombre: string;
  /**
   * Cédula de ciudadanía, **solo dígitos y sin puntos**. Es el identificador por
   * el que se busca a una persona en recepción, así que se guarda en crudo y los
   * puntos los pone `documento()` al pintarlo: si se guardaran formateados,
   * buscar «1045» no encontraría a «1.045.678.912».
   */
  identificacion: string;
  /**
   * C.C., T.I., pasaporte… Opcional solo porque los clientes de `mock.ts` no
   * lo traen; los de la base de datos siempre. Sin él se pinta «C.C.».
   */
  tipoIdentificacion?: TipoIdentificacion;
  /** Cadena vacía si no lo dio: en la base es opcional. */
  correo: string;
  /** Formato colombiano "+57 320 907 8814", o cadena vacía si no lo dio. */
  telefono: string;
  plan: TipoPlan;
  estado: EstadoMembresia;
  /** Vencimiento de la membresía vigente, ISO corto. */
  vencimiento: string;
  /** Alta en el estudio, ISO corto. */
  alta: string;
  /** Momento exacto en que se creó la ficha (ISO con hora). Solo desempata
   *  el orden «Primeros en inscribirse» entre altas del mismo día. */
  creadoEn?: string;
  /** Última clase a la que asistió, o `null` si nunca vino. */
  ultimaAsistencia: string | null;
  /** Lo que cuesta renovar su plan, COP entero. */
  importeRenovacion: number;
  /** Día en que se dio de baja, o `null` si sigue en el estudio. */
  baja: string | null;
};

export type TipoIdentificacion =
  | "C.C."
  | "T.I."
  | "C.E."
  | "Pasaporte"
  | "R.C.";

/**
 * Modalidades de clase que se programan en la agenda.
 *
 * ⚠️ **Lista cerrada, y provisional**: son las tres que tiene sentido esperar en
 * un estudio de reformer, pero **las tiene que confirmar el estudio**. Cerrada y
 * no texto libre por la misma razón que la EPS del alta: escritas a mano, la
 * base acabaría con «Reformer», «reformer» y «Reformer grupal» como tres
 * modalidades distintas y no se podría contar por modalidad nunca.
 */
export type TipoClase = "Reformer" | "Mat" | "Privada";

/**
 * Una clase programada en el horario.
 *
 * Guarda **solo lo que alguien decide**: qué, cuándo, cuánto dura, quién la da y
 * cuánta gente cabe. Todo lo demás —cuándo termina, en qué estado está, cuántos
 * huecos quedan— se deriva; ver `ClaseEnAgenda`.
 *
 * ⚠️ **No guarda `instructora` como nombre, sino `instructoraId`.** Con el
 * nombre copiado, cambiar cómo se llama una miembro del equipo en `/admin/usuarios`
 * dejaría atrás todas sus clases pasadas diciendo el nombre viejo. Es la misma
 * regla por la que `Pago` guarda `clienteId`.
 */
/** Un día sin clases (festivo, vacaciones…). */
export type DiaCerrado = {
  fecha: string;
  motivo: string;
  /** Clases de ese día que se quedaron porque alguien las había reservado. */
  conReservas: number;
};

/** Lo que se cambia en Configuración. */
export type Configuracion = {
  semanasPorDelante: number;
  /** Clientes activos a los que aspira el estudio (dashboard). */
  metaClientes: number;
  horasParaCancelar: number;
  salas: Sala[];
  diasCerrados: DiaCerrado[];
};

/** Las salas del estudio. Reformer y Mat van en la suya; la privada, en la que se elija. */
export type SalaId = "Reformer" | "Mat";

export type Sala = {
  id: SalaId;
  nombre: string;
  /** Tope de cupos de cualquier clase que se dé en ella. */
  capacidad: number;
};

/**
 * Las horas a las que abre el estudio cada día de la semana (ISO: 1 = lunes …
 * 7 = domingo), en `"07:00"`. Salen de las franjas de `horario_semanal`: la
 * agenda pinta un hueco en cada una aunque ese día no haya ninguna clase.
 */
export type HorasDelEstudio = Record<number, string[]>;

export type Clase = {
  id: string;
  tipo: TipoClase;
  sala: SalaId;
  /** ISO corto, `"2026-07-27"`. */
  fecha: string;
  /** 24 h, `"07:00"`. Ver `lib/admin/horario.ts` para el porqué del formato. */
  horaInicio: string;
  /** Minutos. La hora de fin se calcula, no se guarda. */
  duracionMin: number;
  /** Id de un `MiembroEquipo` con rol `Instructora`. */
  instructoraId: string;
  /**
   * Segunda instructora, si la clase la dan dos (nov 2026: Reformer y Mat
   * se dan a la vez con las dos instructoras en las dos salas). `null` = una.
   * ⚠️ Una instructora PUEDE tener dos clases a la misma hora: la base dejó
   * de impedirlo. Lo que no cabe es dos clases en la misma sala.
   */
  instructora2Id: string | null;
  /** Personas que caben. En una `Privada` es 1. */
  cupos: number;
  /**
   * Reservas confirmadas.
   *
   * ⚠️ Hoy es un número escrito en el mock. El día que exista la vista de
   * cliente será un `COUNT` sobre la tabla de reservas y **dejará de poder
   * escribirse**: por eso no está en `BorradorClase`: nadie teclea cuánta gente
   * se ha apuntado.
   */
  reservas: number;
  /**
   * Se anuló después de haberla publicado.
   *
   * ⚠️ **Esto sí se guarda y no se deriva**, al revés que el resto del estado:
   * que una clase se cancelara es un hecho que pasó, y hay gente que la tenía
   * reservada. Borrarla del horario dejaría a esas personas sin explicación.
   */
  cancelada: boolean;
};

/**
 * En qué punto está una clase.
 *
 * ⚠️ **Se calcula, no se guarda** — misma doctrina que `estado_de_membresia()`
 * en la base de datos: un estado guardado envejece solo, y una clase «Programada»
 * de la semana pasada seguiría diciéndolo para siempre.
 *
 * ⚠️ **El orden en que se comprueban ES la definición**, y hay dos casos que se
 * deciden ahí:
 * 1. `Cancelada` gana a todo, incluso cuando ya pasó la fecha: para quien la
 *    tenía reservada, lo que importa es que se anuló, no que el día pasó.
 * 2. `Finalizada` gana a `Llena`: una clase de ayer que estaba llena ya no
 *    admite reservas porque terminó, no porque esté completa.
 */
export type EstadoClase = "Cancelada" | "Finalizada" | "Llena" | "Programada";

/**
 * Lo que consume la agenda: la clase más todo lo que se deduce de ella.
 *
 * La UI **no calcula nada de esto**: recibe el nombre de la instructora ya
 * resuelto, la hora de fin, el estado y los huecos libres. Así la misma clase no
 * puede salir «Llena» en un sitio y «Programada» en otro.
 */
/** Una persona apuntada a una clase. */
/** Lo que se marca de cada reserva cuando la clase ya empezó. */
export type Asistencia = "Asistió" | "No vino";

export type ReservaEnClase = {
  /** Id de la fila de `reservas`: es lo que se borra al quitarla. */
  id: string;
  clienteId: string;
  nombre: string;
  /** `null` = sin marcar. No cambia el saldo: la clase se descontó al reservar. */
  asistencia: Asistencia | null;
};

/** Una clase próxima que se le puede ofrecer a un cliente desde su ficha. */
export type ClaseParaReservar = {
  id: string;
  tipo: TipoClase;
  sala: SalaId;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  instructora: string;
  libres: number;
  /** Ese cliente ya está apuntado. */
  yaReservada: boolean;
};

/** Una membresía con lo que le queda: para saber si alcanza para una fecha. */
export type MembresiaConSaldo = {
  inicio: string;
  vencimiento: string;
  reformer: number;
  mat: number;
};

/** Una clase en el historial de la ficha de un cliente. */
export type ClaseDelCliente = {
  reservaId: string;
  fecha: string;
  horaInicio: string;
  tipo: TipoClase;
  instructora: string;
  cancelada: boolean;
  /** Ya empezó: hasta entonces no hay asistencia que marcar. */
  empezada: boolean;
  asistencia: Asistencia | null;
};

export type ClaseEnAgenda = Clase & {
  /**
   * La serie semanal de la que sale («todos los lunes a las 07:00»), o `null`
   * si se programó para un solo día. Editarla o quitarla pregunta «solo esta /
   * todas las próximas».
   */
  franjaId: string | null;
  /** Último día de su serie («hasta el 28 dic»). `null` si no se repite o si
   *  es de una franja antigua sin fin. */
  serieHasta: string | null;
  /** Nombre resuelto desde la tabla `equipo` a partir de `instructoraId`. */
  instructora: string;
  /** Nombre de la segunda instructora, o `null`. Juntos: `conInstructoras()`. */
  instructora2: string | null;
  /** `"07:50"`, calculada con `finDe()`. */
  horaFin: string;
  estado: EstadoClase;
  /** Cupos sin reservar. Nunca negativo. */
  libres: number;
  /** Ya empezó (por la hora de Bogotá): desde ahí se marca la asistencia. */
  empezada: boolean;
  /** Quién la reservó, por orden alfabético. `reservas` es su longitud. */
  reservados: ReservaEnClase[];
  /** Lista de espera, por orden de llegada (el primero entra al liberarse un cupo). */
  enEspera: { id: string; clienteId: string; nombre: string }[];
  /**
   * `true` si quien mira no puede saber QUIÉN reservó: una instructora en una
   * clase que no da (RLS no le deja leer las fichas). Ve los recuentos, no los
   * nombres, y entonces `nombre` llega vacío.
   */
  nombresOcultos?: boolean;
};

/**
 * Una clase que se está creando o editando en el formulario.
 *
 * ⚠️ **No es una `Clase`, igual que `AltaCliente` no es un `Cliente`.** Faltan
 * tres campos y falta cada uno por su motivo: `id` lo pone quien guarda,
 * `reservas` lo ponen los clientes al reservar y `cancelada` es una acción
 * aparte con su propia confirmación. Un formulario que pudiera escribir esos
 * tres permitiría inventarse asistentes.
 */
export type BorradorClase = {
  tipo: TipoClase;
  /** Solo se elige en una privada: Reformer y Mat van siempre en la suya. */
  sala: SalaId;
  fecha: string;
  horaInicio: string;
  duracionMin: number;
  instructoraId: string;
  /** Opcional. Distinta de la primera (la base lo vuelve a comprobar). */
  instructora2Id: string | null;
  cupos: number;
};

export type RolEquipo = "Instructora" | "Administración" | "Recepción";

export type MiembroEquipo = {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  rol: RolEquipo;
  /** Clases que imparte a la semana. 0 en los roles que no dan clase. */
  clasesSemana: number;
  activo: boolean;
  alta: string;
};

/**
 * Una modalidad del catálogo, con sus condiciones de venta.
 *
 * ⚠️ **El precio y el número de clientes NO se escriben aquí**: el precio sale
 * de `PRECIO_PLAN` (el mismo que cobra cada cliente) y los clientes se cuentan
 * sobre `CLIENTES`. Si el catálogo los guardara por su cuenta, la pantalla de
 * Planes podría decir «$190.000 · 47 clientes» mientras el listado de Usuarios
 * enseña otro precio y otro recuento. Aquí solo vive lo que no se puede
 * deducir de ningún otro sitio: la vigencia y las clases incluidas.
 */
/** Modalidad de un plan (enum `modalidad_plan`). Fusión = Reformer + Mat. */
export type ModalidadPlan = "Mat" | "Reformer" | "Fusión";

export type CondicionesPlan = {
  plan: TipoPlan;
  /** Días que dura la membresía desde que se paga. */
  vigenciaDias: number;
  modalidad: ModalidadPlan;
  /** Clases de cada tipo que trae el plan (oct 2026: ya no hay «ilimitadas»). */
  clasesReformer: number;
  clasesMat: number;
  /** La suma de las dos. La calcula la base. */
  clasesIncluidas: number;
  /** Si se puede vender hoy. Un plan retirado conserva sus clientes vigentes. */
  seVende: boolean;
  /** Para quién es, en una línea. */
  descripcion: string;
  /**
   * Lo que incluye, en frases cortas para la tarjeta de precio.
   *
   * ⚠️ **No repiten el precio, la vigencia ni las clases**: esos tres ya tienen
   * su sitio propio en la tarjeta, y duplicarlos aquí obligaría a acordarse de
   * cambiarlos en dos lugares.
   */
  caracteristicas: string[];
};

/**
 * Un plan que se está creando o editando en el formulario.
 *
 * ⚠️ **No es un `CondicionesPlan`, igual que `AltaCliente` no es un `Cliente`.**
 * El motivo es `TipoPlan`: es una unión de cuatro literales porque cada cliente
 * guarda el suyo, así que un plan nuevo —con nombre libre— no encaja en ese
 * tipo. Forzarlo a `string` obligaría a tocar `Cliente`, `REPARTO_PLANES`, el
 * filtro del listado y el CSV, y todo eso para un formulario que hoy no guarda.
 *
 * El día que haya base de datos, el plan pasará a tener id propio y `TipoPlan`
 * desaparecerá como unión cerrada; ahí `guardarPlan(borrador)` hará el mapeo.
 */
export type BorradorPlan = {
  nombre: string;
  precio: number;
  vigenciaDias: number;
  modalidad: ModalidadPlan;
  clasesReformer: number;
  clasesMat: number;
  seVende: boolean;
  descripcion: string;
  caracteristicas: string[];
  /** Descuento en % (1–90), o `null` sin descuento. */
  descuentoPct: number | null;
  /** Último día del descuento (incluido), o `null` si no tiene fin. */
  descuentoHasta: string | null;
  /** El plan que el cliente ve primero, con la cinta «Plan destacado». Uno
   *  solo en el estudio: marcar otro apaga el anterior (lo hace la base). */
  destacado: boolean;
};

/** Una tarjeta de la pantalla de Planes: condiciones + lo que ha pasado con ellas. */
export type PlanConMetricas = Omit<CondicionesPlan, "plan"> & {
  /** El id de la fila en `planes`. Es la clave: el nombre se puede cambiar. */
  id: string;
  /**
   * El nombre del plan. Texto libre en la base (`planes` es una tabla, no un
   * enum), por eso no es un `TipoPlan`.
   */
  nombreVisible: string;
  precio: number;
  /**
   * Clientes que lo tienen ahora: su última membresía es de este plan y no
   * está vencida. Una membresía «Inactiva» cuenta —el plan sigue pagado, solo
   * que la persona no viene—; una «Vencida» ya no.
   */
  clientes: number;
  /**
   * Cobrado por este plan en los últimos 30 días, o `null` si quien mira no
   * puede ver los pagos (RLS no se los da a las instructoras). `null` y no
   * `0`: sin permiso la base devuelve cero filas, y pintar «$0» haría creer
   * que el plan no vende.
   */
  cobrado30d: number | null;
  /** El descuento tal como está guardado (puede haber caducado: ver `descuentoVigente`). */
  descuentoPct: number | null;
  descuentoHasta: string | null;
  /** Marcado por Administración como el plan destacado de la web del cliente. */
  destacado: boolean;
};

/**
 * Un pago cobrado por el estudio.
 *
 * ⚠️ **Se DERIVA de `CLIENTES`, no se escribe a mano.** Cada pago es la
 * renovación que ya consta en la ficha de un cliente: mismo plan, mismo
 * importe (`PRECIO_PLAN`) y una fecha coherente con su vencimiento. Escrito
 * aparte, el libro sumaría una cosa y el reparto por método otra — que es
 * exactamente el problema que tenían los 121 clientes de `REPARTO_PLANES`.
 */
export type Pago = {
  id: string;
  /** Id del cliente, para enlazar a su ficha. */
  clienteId: string;
  cliente: string;
  plan: TipoPlan;
  metodo: MetodoPago;
  /** ISO corto. */
  fecha: string;
  importe: number;
};

/**
 * Una línea del libro de Finanzas: un cobro a un cliente o un gasto del
 * estudio. Las dos tablas de la base (`pagos` y `gastos`) se juntan aquí
 * porque se leen juntas: un libro que solo enseña lo que entra no cuadra.
 *
 * `importe` va SIEMPRE en positivo; el signo lo pone `tipo`. Así sumar un
 * filtro de solo gastos da «cuánto salió», no un número negativo que hay que
 * leer al revés.
 */
export type Movimiento =
  | {
      tipo: "cobro";
      id: string;
      fecha: string;
      metodo: MetodoPago;
      importe: number;
      clienteId: string;
      cliente: string;
      /** Plan de la membresía que se cobró, o `null` si el pago no la tiene. */
      plan: string | null;
      /** Si Administración lo corrigió (`corregir_cobro`), qué se registró
       *  la primera vez, por qué y quién. `null` = tal cual se cobró. */
      correccion: CorreccionCobro | null;
    }
  | {
      /** Ingreso suelto, sin cliente (alguien que vino a una clase). */
      tipo: "ingreso";
      id: string;
      fecha: string;
      metodo: MetodoPago;
      importe: number;
      categoria: CategoriaIngreso;
      detalle: string | null;
    }
  | {
      tipo: "gasto";
      id: string;
      fecha: string;
      metodo: MetodoPago;
      importe: number;
      concepto: string;
      categoria: CategoriaGasto;
      /** Si tiene factura subida. La ruta no viaja al navegador: el enlace se
       *  firma al pedirlo (`urlComprobante`). */
      comprobante: boolean;
    };

export type CorreccionCobro = {
  importeOriginal: number;
  motivo: string;
  /** ISO con hora. */
  en: string;
  /** Nombre de quien lo corrigió, si sigue en el equipo. */
  por: string | null;
};

/** Tramos de antigüedad de cartera, el estándar contable. */
export type TramoCartera = "1-30 días" | "31-60 días" | "Más de 60 días";

export type CarteraVencida = {
  tramo: TramoCartera;
  importe: number;
  /** Nº de clientes con deuda en ese tramo */
  clientes: number;
};

/** Cifra de cabecera: un número grande con su variación. */
export type Indicador = {
  etiqueta: string;
  valor: number;
  /** Cómo se pinta el valor */
  formato: "moneda" | "numero" | "porcentaje";
  /** Variación vs. el periodo anterior, en puntos porcentuales. `null` cuando
   *  no hay periodo con el que comparar. */
  variacion: number | null;
  /** Si subir es bueno. En cartera pendiente, por ejemplo, subir es malo. */
  subirEsBueno: boolean;
  /** Aclaración corta bajo el número */
  detalle: string;
};

/**
 * Quién ha entrado al panel.
 *
 * Sale de la sesión de Supabase más la fila de `perfiles`
 * (`getUsuarioActual()`).
 */
export type UsuarioActual = {
  nombre: string;
  correo: string;
  /** Lo que se enseña bajo el nombre: «Administradora», «Recepción»… */
  rol: string;
};

/**
 * Una membresía que no está pagada entera (vista `membresias_pendientes`).
 * Lo pendiente no se guarda: es el importe menos la suma de sus pagos.
 */
export type PagoPendiente = {
  membresiaId: string;
  clienteId: string;
  nombre: string;
  telefono: string | null;
  plan: string;
  inicio: string;
  vencimiento: string;
  importe: number;
  pagado: number;
  pendiente: number;
};

/**
 * Lo que la ficha del cliente enseña además de `Cliente`: los datos que se
 * piden en el registro web y en el alta de recepción. Todo opcional (`null`):
 * los clientes antiguos y las altas de recepción no los tienen todos.
 * Teléfonos ya formateados («+57 320 907 8814»).
 */
export type DatosPersonales = {
  fechaNacimiento: string | null;
  direccion: string | null;
  eps: string | null;
  emergencia: { nombre: string | null; telefono: string | null };
  /** Solo los menores. */
  acudiente: { nombre: string; identificacion: string | null; telefono: string | null } | null;
  aceptaTerminos: boolean;
};

/**
 * Un plan que el cliente compró (una fila de `membresias`), para el historial
 * de su ficha. El importe es el que pagó entonces: cambiar el precio del plan
 * después no lo toca.
 */
export type PlanAdquirido = {
  id: string;
  /** El id del plan comprado: decide el derecho a la campaña de apertura. */
  planId: string;
  plan: string;
  modalidad: ModalidadPlan;
  inicio: string;
  vencimiento: string;
  importe: number;
  clasesReformer: number;
  clasesMat: number;
  /** Suma de sus pagos. `null` para quien no puede ver los pagos (RLS). */
  pagado: number | null;
};
