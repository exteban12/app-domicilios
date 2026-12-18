// Tipos compartidos entre backend y frontend (solo describen el contrato JSON).
// No importar Prisma ni código de servidor desde aquí.

export const ESTADOS_DOMICILIO = ["pendiente", "confirmado", "entregado", "cancelado"] as const;
export type EstadoDomicilio = (typeof ESTADOS_DOMICILIO)[number];

export type Cliente = {
  id: number;
  nombre: string;
  telefono: string;
  direccion: string;
  indicaciones?: string | null;
  fechaNacimiento?: string | null;
  creadoEn?: string;
  actualizadoEn?: string;
};

export type Turno = {
  id: number;
  nombre?: string | null;
  estado: "abierto" | "cerrado";
  ultimoNumero: number;
  inicioEn: string;
  finEn?: string | null;
};

export type DomicilioItem = {
  id?: number;
  nombre: string;
  categoria?: string | null;
  precio: number;
  cantidad: number;
  guarniciones?: string | null;
  notas?: string | null;
};

export type Domicilio = {
  id: number;
  clienteId: number;
  turnoId: number | null;
  numeroTurno: number | null;
  estado: EstadoDomicilio;
  notaPedido?: string | null;
  especificaciones?: string | null;
  direccionEntrega?: string | null;
  indicacionesEntrega?: string | null;
  barrioEntrega?: string | null;
  costoDomicilio?: number;
  total?: number;
  confirmadoEn?: string | null;
  entregadoEn?: string | null;
  creadoEn?: string;
  cliente: Cliente;
  items?: DomicilioItem[];
};

export type ReporteDia = { fecha: string; total: number };

export type ReporteTurno = {
  turnoId: number;
  nombre?: string | null;
  inicioEn: string;
  total: number;
};

export type ReporteTotals = {
  entregados: number;
  confirmadosPendientes: number;
  cancelados: number;
};

export type Reporte = {
  from: string;
  to: string;
  timeZone: string;
  totals: ReporteTotals;
  porDia: Record<string, number>;
  dias: ReporteDia[];
  porTurno: ReporteTurno[];
};

