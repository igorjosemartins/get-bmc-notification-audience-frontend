import type { ApiErrorKind, LoginErrorKind } from "../api";
import type { NotificationType } from "../constants";
import type { GanadoresLineError } from "../lib/ganadores";

export type Locale = "pt" | "es" | "en";

export const LOCALES: { value: Locale; label: string; name: string; intl: string }[] = [
  { value: "pt", label: "PT", name: "Português", intl: "pt-BR" },
  { value: "es", label: "ES", name: "Español", intl: "es-AR" },
  { value: "en", label: "EN", name: "English", intl: "en-US" },
];

export type AuthNotice = "sessionExpired" | "forbidden" | "missingClientId" | "gisFailed";

export type FileError =
  | "noUserId"
  | "noAudienceColumns"
  | "empty"
  | "noValidUsers"
  | "noValidContacts"
  | "unreadable"
  | "duplicate";

// Motivos de exclusão conhecidos; outros que a API devolver aparecem com o nome da chave.
export type ExclusionReason = "optOut" | "subscribed" | "notInBase";

export interface SummaryData {
  type: NotificationType;
  /** Ausente no lanzamiento e no ganadores. */
  eventId?: number;
  date?: string;
  brand?: string;
  /** undefined: tipo sem filtro de província; []: todas. */
  provinces?: string[];
  /** reenganche: hash do link do redirect. */
  redirectHash?: string;
  /** Tipos por arquivo: nomes dos arquivos, total de linhas lidas e usuários enviados (válidos e sem repetidos). */
  files?: { names: string[]; rows: number; users: number };
  /** Tipos por texto colado (ganadores): linhas de dados e quantas foram descartadas. */
  text?: { lines: number; discarded: number };
}

const pt = {
  appTitle: "Audiências BMC",
  logout: "Sair",
  devBanner: "Modo de desenvolvimento: login desativado (VITE_AUTH_DEV_BYPASS).",

  preferences: {
    theme: "Tema",
    toDark: "Ativar modo escuro",
    toLight: "Ativar modo claro",
    language: "Idioma",
  },

  login: {
    subtitle: "Bases de contatos para as notificações ativas de WhatsApp dos eventos BMC.",
    loading: "Carregando…",
    hint: "Use sua conta Google da empresa.",
    or: "ou",
    email: "E-mail",
    emailPlaceholder: "nome@digitalbot.com.br",
    password: "Senha",
    submit: "Entrar",
    submitting: "Entrando…",
    passwordHint: "Use seu e-mail da empresa e a senha de acesso compartilhada.",
    noMethod: "Nenhuma forma de login habilitada (VITE_GOOGLE_LOGIN_ENABLED / VITE_PASSWORD_LOGIN_ENABLED).",
    errors: {
      invalidCredentials: "E-mail ou senha incorretos.",
      tooManyAttempts: (minutes: number) => `Muitas tentativas com senha errada. Tente de novo em ${minutes} min.`,
      invalid: "Dados inválidos.",
      network: "Não foi possível conectar à API. Verifique sua conexão e tente de novo.",
      server: "Falha no servidor. Tente de novo em instantes.",
    } satisfies Record<LoginErrorKind, unknown>,
  },

  authNotices: {
    sessionExpired: "Sua sessão expirou. Entre novamente.",
    forbidden: "Acesso restrito a contas da empresa.",
    missingClientId: "VITE_GOOGLE_CLIENT_ID não configurado.",
    gisFailed: "Não foi possível carregar o login do Google. Recarregue a página.",
  } satisfies Record<AuthNotice, string>,

  apiErrors: {
    network: "Não foi possível conectar à API. Verifique sua conexão e tente de novo.",
    invalid: "Parâmetros inválidos.",
    unauthorized: "Sua sessão expirou. Entre novamente.",
    forbidden: "Acesso restrito a contas da empresa.",
    server: "Falha ao buscar os dados na Stellantis ou na base de opt-outs. Tente de novo em instantes.",
    tooLarge: "O arquivo é grande demais para a API (limite de 20 MB). Divida-o em partes menores.",
  } satisfies Record<ApiErrorKind, string>,
  invalidDetail: (detail: string) => `Parâmetros inválidos: ${detail}`,
  unexpectedError: "Erro inesperado. Tente de novo.",

  form: {
    typeLegend: "Tipo de notificação",
    typeDescriptions: {
      confirmacion: "Inscritos no evento na data escolhida.",
      beneficio: "Inscritos no evento na data escolhida, menos opt-outs da marca.",
      convocatoria: "Membros do clube da marca, menos opt-outs e menos quem já está inscrito no evento na data escolhida.",
      lanzamiento: "Telefones do relatório da Blip enviado, menos duplicados, inválidos e opt-outs da marca.",
      ganadores: "Base enviada pelo cliente (Nombre | Apellido | Teléfono), formatada como a de confirmação. Sem excluir opt-outs.",
      reenganche: "Contatos da base da convocatoria que clicaram no link do redirect, menos quem já está inscrito no evento na data escolhida.",
    } satisfies Record<NotificationType, string>,
    eventId: "ID do evento",
    eventIdPlaceholder: "Ex.: 1234",
    date: "Data do evento",
    enterEventId: "Informe o ID do evento para ver as datas.",
    loadingDates: "Buscando datas…",
    noDates: "Esse evento não tem inscritos em nenhuma data.",
    select: "Selecione…",
    timeZone: "(Buenos Aires)",
    brand: "Marca",
    optional: "(opcional)",
    imageUrl: "Link de imagem",
    imageUrlInvalid: "Informe uma URL completa, começando com http:// ou https://.",
    imageUrlHint: "Entra no CSV na coluna “urllink”, repetido para todos os contatos.",
    redirectLink: "Link do redirect da NA de Convocatoria",
    redirectLinkHint: "O link enviado na NA de convocatoria. Os cliques nele dizem quem se interessou pelo evento.",
    redirectLinkInvalid: (example: string) => `Informe o link completo do redirect, no formato ${example}.`,
    file: "Relatórios da Blip (CSV)",
    chooseFile: "Adicionar arquivos",
    noFileChosen: "Nenhum arquivo adicionado",
    fileHint: "CSV exportado do gerenciador de relatórios da Blip, separado por “|”, com a coluna UserId. Se o relatório veio dividido em partes, adicione todas. Só os usuários de WhatsApp válidos, sem repetidos, são enviados. Os arquivos são lidos só no navegador.",
    audienceFile: "Base da NA de Convocatoria (CSV)",
    audienceFileHint: "O CSV baixado aqui na convocatoria desse evento, com as colunas “phone” e “1” (nome). Se a convocatoria foi gerada em partes, adicione todas. Os arquivos são lidos só no navegador.",
    fileReading: "Lendo os arquivos…",
    fileCounts: (rows: string, rowsPlural: boolean, users: string, usersPlural: boolean) =>
      `${rows} linha${rowsPlural ? "s" : ""} · ${users} usuário${usersPlural ? "s" : ""}`,
    filesLoaded: (rows: string, files: number, users: string, usersPlural: boolean) =>
      `${rows} linhas em ${files} arquivo${files > 1 ? "s" : ""} → ${users} usuário${usersPlural ? "s" : ""} único${usersPlural ? "s" : ""} para enviar.`,
    removeFile: "Remover",
    removeFileLabel: (name: string) => `Remover ${name}`,
    fileRejected: (name: string, reason: string) => `“${name}” não foi adicionado: ${reason}`,
    fileErrors: {
      noUserId: "não tem a coluna “UserId”. Confira se é o relatório da Blip, separado por “|”.",
      noAudienceColumns: "não tem as colunas “phone” e “1”. Confira se é o CSV baixado aqui na convocatoria.",
      empty: "não tem nenhuma linha de dados.",
      noValidUsers: "nenhuma linha tem um UserId de WhatsApp válido (<número>@wa.gw.msging.net).",
      noValidContacts: "nenhuma linha tem um telefone válido.",
      unreadable: "não foi possível ler o arquivo.",
      duplicate: "esse arquivo já está na lista.",
    } satisfies Record<FileError, string>,
    ganadoresText: "Base dos ganadores",
    ganadoresPlaceholder: "Nombre | Apellido | Teléfono\nIgor | Martins | 1111112222",
    ganadoresHint:
      "Cole a base enviada pelo cliente: uma pessoa por linha, no formato “Nombre | Apellido | Teléfono”. O cabeçalho é opcional. O telefone pode vir sem +549 (ele é acrescentado). O texto é lido só no navegador.",
    ganadoresParsed: (lines: string, linesPlural: boolean, contacts: string, contactsPlural: boolean) =>
      `${lines} linha${linesPlural ? "s" : ""} → ${contacts} contato${contactsPlural ? "s" : ""} para o CSV.`,
    ganadoresDiscarded: (n: string, plural: boolean) =>
      `${n} linha${plural ? "s" : ""} descartada${plural ? "s" : ""}:`,
    ganadoresLine: (line: number, reason: string) => `Linha ${line}: ${reason}`,
    ganadoresMoreLines: (n: string) => `…e mais ${n}.`,
    ganadoresErrors: {
      columns: "não tem exatamente 3 colunas separadas por “|”.",
      noPhone: "sem telefone.",
      duplicate: "telefone repetido (fica só a primeira ocorrência).",
    } satisfies Record<GanadoresLineError, string>,
    generate: "Gerar base",
    generating: "Gerando base…",
    missing: (fields: string) => `Falta: ${fields}.`,
    missingFields: {
      eventId: "ID do evento",
      date: "data",
      brand: "marca",
      redirectLink: "link do redirect",
      file: "arquivo",
      text: "base dos ganadores",
      imageUrl: "link de imagem",
    },
    convocatoriaSlow: "A convocatoria baixa todos os membros do clube e pode levar alguns segundos.",
    lanzamientoSlow: "O relatório é grande e a verificação dos opt-outs pode levar alguns segundos.",
  },

  provinces: {
    legend: "Províncias",
    none: "Nenhuma selecionada: entram todas as províncias.",
    selected: (n: number) => `${n} selecionada${n > 1 ? "s" : ""}.`,
    clear: "Limpar",
    otherPlaceholder: "Outro nome (como está no cadastro)",
    add: "Adicionar",
    remove: (name: string) => `Remover ${name}`,
    matchHint:
      "A API compara o nome exato do cadastro (ignorando acentos, maiúsculas e espaços). Variações como “Bs. As.” precisam ser adicionadas à parte.",
  },

  image: {
    alt: "Pré-visualização do link de imagem",
    loading: "Carregando pré-visualização…",
    loaded: (w: number, h: number) => `Confira se é a imagem certa. Tamanho original: ${w} × ${h} px.`,
    error:
      "Não foi possível carregar a imagem desse link. Confira se a URL está correta, se aponta direto para o arquivo da imagem (e não para uma página) e se ela é pública. O CSV ainda pode ser baixado, mas a notificação pode sair sem imagem.",
  },

  result: {
    empty: "Nenhum contato encontrado",
    count: (n: string, plural: boolean) => `${n} contato${plural ? "s" : ""}`,
    download: "Baixar CSV",
    downloadBlocked: "Corrija o link de imagem para baixar",
    downloadNeedsImage: "Informe o link de imagem para baixar",
    phone: "Telefone",
    name: "Nome",
    showing: (shown: string, total: string) => `Mostrando ${shown} de ${total}.`,
    previewCap: (max: string) => `A prévia vai até ${max}; o CSV traz todos.`,
    previewCapNoCsv: (max: string) => `A prévia vai até ${max}.`,
    showMore: (n: string) => `Mostrar mais ${n}`,
    showLess: "Mostrar menos",
    summaryEvent: (id: number) => `Evento ${id}`,
    summaryRedirect: (hash: string) => `Redirect ${hash}`,
    summaryAllProvinces: "todas as províncias",
    summaryTextLines: (lines: string, discarded: string, discardedPlural: boolean) =>
      `${lines} linhas coladas, ${discarded} descartada${discardedPlural ? "s" : ""}`,
    summaryFileRows: (rows: string, users: string, base: string, multiple: boolean) =>
      `${rows} linhas ${multiple ? "nos arquivos" : "no arquivo"}, ${users} usuários únicos, ${base} na base`,
    tabsLabel: "Base e contatos removidos",
    baseTab: "Base",
    baseHint: "Contatos que vão no CSV.",
    excludedEmpty: "Nenhum contato removido por esse motivo.",
    excludedReasons: {
      optOut: "Opt-out",
      subscribed: "Já inscritos",
      notInBase: "Fora da base",
    } satisfies Record<ExclusionReason, string>,
    excludedHints: {
      optOut: "Pediram opt-out da marca. Não vão no CSV.",
      subscribed: "Já inscritos no evento na data escolhida. Não vão no CSV.",
      notInBase:
        "Clicaram no link do redirect, mas não estão na base da convocatoria enviada (ex.: receberam o link encaminhado, fora da NA). Só o telefone, sem nome. Não vão no CSV.",
    } satisfies Record<ExclusionReason, string>,
  },
};

export type Messages = typeof pt;

const es: Messages = {
  appTitle: "Audiencias BMC",
  logout: "Salir",
  devBanner: "Modo de desarrollo: login desactivado (VITE_AUTH_DEV_BYPASS).",

  preferences: {
    theme: "Tema",
    toDark: "Activar modo oscuro",
    toLight: "Activar modo claro",
    language: "Idioma",
  },

  login: {
    subtitle: "Bases de contactos para las notificaciones activas de WhatsApp de los eventos BMC.",
    loading: "Cargando…",
    hint: "Usá tu cuenta de Google de la empresa.",
    or: "o",
    email: "Correo electrónico",
    emailPlaceholder: "nombre@digitalbot.com.br",
    password: "Contraseña",
    submit: "Ingresar",
    submitting: "Ingresando…",
    passwordHint: "Usá tu correo de la empresa y la contraseña de acceso compartida.",
    noMethod: "No hay ningún método de login habilitado (VITE_GOOGLE_LOGIN_ENABLED / VITE_PASSWORD_LOGIN_ENABLED).",
    errors: {
      invalidCredentials: "Correo o contraseña incorrectos.",
      tooManyAttempts: (minutes: number) => `Demasiados intentos con contraseña incorrecta. Intentá de nuevo en ${minutes} min.`,
      invalid: "Datos inválidos.",
      network: "No se pudo conectar con la API. Revisá tu conexión e intentá de nuevo.",
      server: "Falla en el servidor. Intentá de nuevo en unos instantes.",
    },
  },

  authNotices: {
    sessionExpired: "Tu sesión expiró. Ingresá de nuevo.",
    forbidden: "Acceso restringido a cuentas de la empresa.",
    missingClientId: "VITE_GOOGLE_CLIENT_ID no está configurado.",
    gisFailed: "No se pudo cargar el login de Google. Recargá la página.",
  },

  apiErrors: {
    network: "No se pudo conectar con la API. Revisá tu conexión e intentá de nuevo.",
    invalid: "Parámetros inválidos.",
    unauthorized: "Tu sesión expiró. Ingresá de nuevo.",
    forbidden: "Acceso restringido a cuentas de la empresa.",
    server: "Falló la consulta a Stellantis o a la base de opt-outs. Intentá de nuevo en unos instantes.",
    tooLarge: "El archivo es demasiado grande para la API (límite de 20 MB). Dividilo en partes más chicas.",
  },
  invalidDetail: (detail: string) => `Parámetros inválidos: ${detail}`,
  unexpectedError: "Error inesperado. Intentá de nuevo.",

  form: {
    typeLegend: "Tipo de notificación",
    typeDescriptions: {
      confirmacion: "Inscriptos en el evento en la fecha elegida.",
      beneficio: "Inscriptos en el evento en la fecha elegida, menos los opt-outs de la marca.",
      convocatoria: "Miembros del club de la marca, menos los opt-outs y menos quienes ya están inscriptos en el evento en la fecha elegida.",
      lanzamiento: "Teléfonos del reporte de Blip subido, menos duplicados, inválidos y opt-outs de la marca.",
      ganadores: "Base enviada por el cliente (Nombre | Apellido | Teléfono), con el formato de la de confirmación. Sin quitar opt-outs.",
      reenganche: "Contactos de la base de la convocatoria que hicieron clic en el link del redirect, menos quienes ya están inscriptos en el evento en la fecha elegida.",
    },
    eventId: "ID del evento",
    eventIdPlaceholder: "Ej.: 1234",
    date: "Fecha del evento",
    enterEventId: "Ingresá el ID del evento para ver las fechas.",
    loadingDates: "Buscando fechas…",
    noDates: "Este evento no tiene inscriptos en ninguna fecha.",
    select: "Seleccioná…",
    timeZone: "(Buenos Aires)",
    brand: "Marca",
    optional: "(opcional)",
    imageUrl: "Link de imagen",
    imageUrlInvalid: "Ingresá una URL completa, que empiece con http:// o https://.",
    imageUrlHint: "Va en el CSV en la columna “urllink”, repetido para todos los contactos.",
    redirectLink: "Link del redirect de la NA de Convocatoria",
    redirectLinkHint: "El link enviado en la NA de convocatoria. Los clics en él muestran quién se interesó en el evento.",
    redirectLinkInvalid: (example: string) => `Ingresá el link completo del redirect, con el formato ${example}.`,
    file: "Reportes de Blip (CSV)",
    chooseFile: "Agregar archivos",
    noFileChosen: "Ningún archivo agregado",
    fileHint: "CSV exportado del gestor de reportes de Blip, separado por “|”, con la columna UserId. Si el reporte vino dividido en partes, agregalas todas. Solo se envían los usuarios de WhatsApp válidos, sin repetidos. Los archivos se leen solo en el navegador.",
    audienceFile: "Base de la NA de Convocatoria (CSV)",
    audienceFileHint: "El CSV descargado acá en la convocatoria de ese evento, con las columnas “phone” y “1” (nombre). Si la convocatoria se generó en partes, agregalas todas. Los archivos se leen solo en el navegador.",
    fileReading: "Leyendo los archivos…",
    fileCounts: (rows: string, rowsPlural: boolean, users: string, usersPlural: boolean) =>
      `${rows} fila${rowsPlural ? "s" : ""} · ${users} usuario${usersPlural ? "s" : ""}`,
    filesLoaded: (rows: string, files: number, users: string, usersPlural: boolean) =>
      `${rows} filas en ${files} archivo${files > 1 ? "s" : ""} → ${users} usuario${usersPlural ? "s" : ""} único${usersPlural ? "s" : ""} para enviar.`,
    removeFile: "Quitar",
    removeFileLabel: (name: string) => `Quitar ${name}`,
    fileRejected: (name: string, reason: string) => `“${name}” no se agregó: ${reason}`,
    fileErrors: {
      noUserId: "no tiene la columna “UserId”. Verificá que sea el reporte de Blip, separado por “|”.",
      noAudienceColumns: "no tiene las columnas “phone” y “1”. Verificá que sea el CSV descargado acá en la convocatoria.",
      empty: "no tiene ninguna fila de datos.",
      noValidUsers: "ninguna fila tiene un UserId de WhatsApp válido (<número>@wa.gw.msging.net).",
      noValidContacts: "ninguna fila tiene un teléfono válido.",
      unreadable: "no se pudo leer el archivo.",
      duplicate: "ese archivo ya está en la lista.",
    },
    ganadoresText: "Base de ganadores",
    ganadoresPlaceholder: "Nombre | Apellido | Teléfono\nIgor | Martins | 1111112222",
    ganadoresHint:
      "Pegá la base enviada por el cliente: una persona por línea, con el formato “Nombre | Apellido | Teléfono”. El encabezado es opcional. El teléfono puede venir sin +549 (se agrega). El texto se lee solo en el navegador.",
    ganadoresParsed: (lines: string, linesPlural: boolean, contacts: string, contactsPlural: boolean) =>
      `${lines} línea${linesPlural ? "s" : ""} → ${contacts} contacto${contactsPlural ? "s" : ""} para el CSV.`,
    ganadoresDiscarded: (n: string, plural: boolean) =>
      `${n} línea${plural ? "s" : ""} descartada${plural ? "s" : ""}:`,
    ganadoresLine: (line: number, reason: string) => `Línea ${line}: ${reason}`,
    ganadoresMoreLines: (n: string) => `…y ${n} más.`,
    ganadoresErrors: {
      columns: "no tiene exactamente 3 columnas separadas por “|”.",
      noPhone: "sin teléfono.",
      duplicate: "teléfono repetido (queda solo la primera aparición).",
    },
    generate: "Generar base",
    generating: "Generando base…",
    missing: (fields: string) => `Falta: ${fields}.`,
    missingFields: {
      eventId: "ID del evento",
      date: "fecha",
      brand: "marca",
      redirectLink: "link del redirect",
      file: "archivo",
      text: "base de ganadores",
      imageUrl: "link de imagen",
    },
    convocatoriaSlow: "La convocatoria descarga todos los miembros del club y puede tardar algunos segundos.",
    lanzamientoSlow: "El reporte es grande y la verificación de los opt-outs puede tardar algunos segundos.",
  },

  provinces: {
    legend: "Provincias",
    none: "Ninguna seleccionada: entran todas las provincias.",
    selected: (n: number) => `${n} seleccionada${n > 1 ? "s" : ""}.`,
    clear: "Limpiar",
    otherPlaceholder: "Otro nombre (como figura en el registro)",
    add: "Agregar",
    remove: (name: string) => `Quitar ${name}`,
    matchHint:
      "La API compara el nombre exacto del registro (sin tener en cuenta tildes, mayúsculas ni espacios). Variantes como “Bs. As.” se tienen que agregar aparte.",
  },

  image: {
    alt: "Vista previa del link de imagen",
    loading: "Cargando vista previa…",
    loaded: (w: number, h: number) => `Verificá que sea la imagen correcta. Tamaño original: ${w} × ${h} px.`,
    error:
      "No se pudo cargar la imagen de este link. Verificá que la URL sea correcta, que apunte directo al archivo de la imagen (y no a una página) y que sea pública. El CSV se puede descargar igual, pero la notificación podría salir sin imagen.",
  },

  result: {
    empty: "No se encontraron contactos",
    count: (n: string, plural: boolean) => `${n} contacto${plural ? "s" : ""}`,
    download: "Descargar CSV",
    downloadBlocked: "Corregí el link de imagen para descargar",
    downloadNeedsImage: "Ingresá el link de imagen para descargar",
    phone: "Teléfono",
    name: "Nombre",
    showing: (shown: string, total: string) => `Mostrando ${shown} de ${total}.`,
    previewCap: (max: string) => `La vista previa llega hasta ${max}; el CSV trae todos.`,
    previewCapNoCsv: (max: string) => `La vista previa llega hasta ${max}.`,
    showMore: (n: string) => `Mostrar ${n} más`,
    showLess: "Mostrar menos",
    summaryEvent: (id: number) => `Evento ${id}`,
    summaryRedirect: (hash: string) => `Redirect ${hash}`,
    summaryAllProvinces: "todas las provincias",
    summaryTextLines: (lines: string, discarded: string, discardedPlural: boolean) =>
      `${lines} líneas pegadas, ${discarded} descartada${discardedPlural ? "s" : ""}`,
    summaryFileRows: (rows: string, users: string, base: string, multiple: boolean) =>
      `${rows} filas ${multiple ? "en los archivos" : "en el archivo"}, ${users} usuarios únicos, ${base} en la base`,
    tabsLabel: "Base y contactos quitados",
    baseTab: "Base",
    baseHint: "Contactos que van en el CSV.",
    excludedEmpty: "Ningún contacto quitado por este motivo.",
    excludedReasons: {
      optOut: "Opt-out",
      subscribed: "Ya inscriptos",
      notInBase: "Fuera de la base",
    },
    excludedHints: {
      optOut: "Pidieron opt-out de la marca. No van en el CSV.",
      subscribed: "Ya inscriptos en el evento en la fecha elegida. No van en el CSV.",
      notInBase:
        "Hicieron clic en el link del redirect, pero no están en la base de la convocatoria subida (ej.: recibieron el link reenviado, fuera de la NA). Solo el teléfono, sin nombre. No van en el CSV.",
    },
  },
};

const en: Messages = {
  appTitle: "BMC Audiences",
  logout: "Sign out",
  devBanner: "Development mode: sign-in disabled (VITE_AUTH_DEV_BYPASS).",

  preferences: {
    theme: "Theme",
    toDark: "Switch to dark mode",
    toLight: "Switch to light mode",
    language: "Language",
  },

  login: {
    subtitle: "Contact lists for the active WhatsApp notifications of BMC events.",
    loading: "Loading…",
    hint: "Use your company Google account.",
    or: "or",
    email: "Email",
    emailPlaceholder: "name@digitalbot.com.br",
    password: "Password",
    submit: "Sign in",
    submitting: "Signing in…",
    passwordHint: "Use your company email and the shared access password.",
    noMethod: "No sign-in method enabled (VITE_GOOGLE_LOGIN_ENABLED / VITE_PASSWORD_LOGIN_ENABLED).",
    errors: {
      invalidCredentials: "Incorrect email or password.",
      tooManyAttempts: (minutes: number) => `Too many wrong passwords. Try again in ${minutes} min.`,
      invalid: "Invalid data.",
      network: "Could not connect to the API. Check your connection and try again.",
      server: "Server error. Please try again in a moment.",
    },
  },

  authNotices: {
    sessionExpired: "Your session has expired. Please sign in again.",
    forbidden: "Access is restricted to company accounts.",
    missingClientId: "VITE_GOOGLE_CLIENT_ID is not set.",
    gisFailed: "Could not load Google sign-in. Please reload the page.",
  },

  apiErrors: {
    network: "Could not reach the API. Check your connection and try again.",
    invalid: "Invalid parameters.",
    unauthorized: "Your session has expired. Please sign in again.",
    forbidden: "Access is restricted to company accounts.",
    server: "Failed to fetch data from Stellantis or the opt-out database. Please try again shortly.",
    tooLarge: "The file is too large for the API (20 MB limit). Split it into smaller parts.",
  },
  invalidDetail: (detail: string) => detail,
  unexpectedError: "Unexpected error. Please try again.",

  form: {
    typeLegend: "Notification type",
    typeDescriptions: {
      confirmacion: "People registered for the event on the selected date.",
      beneficio: "People registered for the event on the selected date, minus the brand's opt-outs.",
      convocatoria: "The brand's club members, minus opt-outs and minus anyone already registered for the event on the selected date.",
      lanzamiento: "Phone numbers from the uploaded Blip report, minus duplicates, invalid entries and the brand's opt-outs.",
      ganadores: "List sent by the client (Nombre | Apellido | Teléfono), formatted like the confirmation one. Opt-outs are not removed.",
      reenganche: "Contacts from the convocatoria list who clicked the redirect link, minus anyone already registered for the event on the selected date.",
    },
    eventId: "Event ID",
    eventIdPlaceholder: "E.g. 1234",
    date: "Event date",
    enterEventId: "Enter the event ID to see its dates.",
    loadingDates: "Loading dates…",
    noDates: "This event has no registrations on any date.",
    select: "Select…",
    timeZone: "(Buenos Aires)",
    brand: "Brand",
    optional: "(optional)",
    imageUrl: "Image link",
    imageUrlInvalid: "Enter a full URL starting with http:// or https://.",
    imageUrlHint: "Goes into the CSV in the “urllink” column, repeated for every contact.",
    redirectLink: "Redirect link from the Convocatoria notification",
    redirectLinkHint: "The link sent in the convocatoria notification. Its clicks show who was interested in the event.",
    redirectLinkInvalid: (example: string) => `Enter the full redirect link, in the format ${example}.`,
    file: "Blip reports (CSV)",
    chooseFile: "Add files",
    noFileChosen: "No files added",
    fileHint: "CSV exported from Blip's report manager, separated by “|”, with the UserId column. If the report came split into parts, add them all. Only valid WhatsApp users, without repeats, are sent. The files are only read in the browser.",
    audienceFile: "Convocatoria notification list (CSV)",
    audienceFileHint: "The CSV downloaded here for this event's convocatoria, with the “phone” and “1” (name) columns. If the convocatoria was generated in parts, add them all. The files are only read in the browser.",
    fileReading: "Reading the files…",
    fileCounts: (rows: string, rowsPlural: boolean, users: string, usersPlural: boolean) =>
      `${rows} row${rowsPlural ? "s" : ""} · ${users} user${usersPlural ? "s" : ""}`,
    filesLoaded: (rows: string, files: number, users: string, usersPlural: boolean) =>
      `${rows} rows in ${files} file${files > 1 ? "s" : ""} → ${users} unique user${usersPlural ? "s" : ""} to send.`,
    removeFile: "Remove",
    removeFileLabel: (name: string) => `Remove ${name}`,
    fileRejected: (name: string, reason: string) => `“${name}” was not added: ${reason}`,
    fileErrors: {
      noUserId: "it has no “UserId” column. Check that it is the Blip report, separated by “|”.",
      noAudienceColumns: "it has no “phone” and “1” columns. Check that it is the CSV downloaded here for the convocatoria.",
      empty: "it has no data rows.",
      noValidUsers: "no row has a valid WhatsApp UserId (<number>@wa.gw.msging.net).",
      noValidContacts: "no row has a valid phone number.",
      unreadable: "the file could not be read.",
      duplicate: "this file is already in the list.",
    },
    ganadoresText: "Winners list",
    ganadoresPlaceholder: "Nombre | Apellido | Teléfono\nIgor | Martins | 1111112222",
    ganadoresHint:
      "Paste the list sent by the client: one person per line, as “Nombre | Apellido | Teléfono”. The header is optional. The phone may come without +549 (it is added). The text is only read in the browser.",
    ganadoresParsed: (lines: string, linesPlural: boolean, contacts: string, contactsPlural: boolean) =>
      `${lines} line${linesPlural ? "s" : ""} → ${contacts} contact${contactsPlural ? "s" : ""} for the CSV.`,
    ganadoresDiscarded: (n: string, plural: boolean) => `${n} line${plural ? "s" : ""} discarded:`,
    ganadoresLine: (line: number, reason: string) => `Line ${line}: ${reason}`,
    ganadoresMoreLines: (n: string) => `…and ${n} more.`,
    ganadoresErrors: {
      columns: "does not have exactly 3 columns separated by “|”.",
      noPhone: "no phone number.",
      duplicate: "repeated phone number (only the first one is kept).",
    },
    generate: "Generate list",
    generating: "Generating list…",
    missing: (fields: string) => `Missing: ${fields}.`,
    missingFields: {
      eventId: "event ID",
      date: "date",
      brand: "brand",
      redirectLink: "redirect link",
      file: "file",
      text: "winners list",
      imageUrl: "image link",
    },
    convocatoriaSlow: "Convocatoria downloads every club member and may take a few seconds.",
    lanzamientoSlow: "The report is large and checking opt-outs may take a few seconds.",
  },

  provinces: {
    legend: "Provinces",
    none: "None selected: all provinces are included.",
    selected: (n: number) => `${n} selected.`,
    clear: "Clear",
    otherPlaceholder: "Another name (as it appears in the records)",
    add: "Add",
    remove: (name: string) => `Remove ${name}`,
    matchHint:
      "The API matches the exact name in the records (ignoring accents, case and spaces). Variants such as “Bs. As.” must be added separately.",
  },

  image: {
    alt: "Image link preview",
    loading: "Loading preview…",
    loaded: (w: number, h: number) => `Check that this is the right image. Original size: ${w} × ${h} px.`,
    error:
      "Could not load the image from this link. Check that the URL is correct, points directly to the image file (not to a page) and is public. You can still download the CSV, but the notification may go out without an image.",
  },

  result: {
    empty: "No contacts found",
    count: (n: string, plural: boolean) => `${n} contact${plural ? "s" : ""}`,
    download: "Download CSV",
    downloadBlocked: "Fix the image link to download",
    downloadNeedsImage: "Enter the image link to download",
    phone: "Phone",
    name: "Name",
    showing: (shown: string, total: string) => `Showing ${shown} of ${total}.`,
    previewCap: (max: string) => `The preview stops at ${max}; the CSV has everyone.`,
    previewCapNoCsv: (max: string) => `The preview stops at ${max}.`,
    showMore: (n: string) => `Show ${n} more`,
    showLess: "Show less",
    summaryEvent: (id: number) => `Event ${id}`,
    summaryRedirect: (hash: string) => `Redirect ${hash}`,
    summaryAllProvinces: "all provinces",
    summaryTextLines: (lines: string, discarded: string, _discardedPlural: boolean) =>
      `${lines} pasted lines, ${discarded} discarded`,
    summaryFileRows: (rows: string, users: string, base: string, multiple: boolean) =>
      `${rows} rows in the ${multiple ? "files" : "file"}, ${users} unique users, ${base} in the list`,
    tabsLabel: "List and removed contacts",
    baseTab: "List",
    baseHint: "Contacts that go into the CSV.",
    excludedEmpty: "No contacts removed for this reason.",
    excludedReasons: {
      optOut: "Opt-out",
      subscribed: "Already registered",
      notInBase: "Not in the list",
    },
    excludedHints: {
      optOut: "Opted out of the brand. Not included in the CSV.",
      subscribed: "Already registered for the event on the selected date. Not included in the CSV.",
      notInBase:
        "Clicked the redirect link, but are not in the uploaded convocatoria list (e.g. got the link forwarded, outside the notification). Phone only, no name. Not included in the CSV.",
    },
  },
};

export const MESSAGES: Record<Locale, Messages> = { pt, es, en };
