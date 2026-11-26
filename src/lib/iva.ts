/**
 * Calcula IVA desde el total (precio ya incluye IVA).
 * base = round(total * 10000 / (10000 + iva_bps))
 * iva  = total - base
 * No acumula redondeos al operar sobre el total (spec §7.2).
 */
export function calcularIva(totalCentavos: number, ivaBps: number): {
  base: number
  iva: number
  total: number
} {
  if (totalCentavos < 0 || ivaBps < 0) throw new RangeError('Valores negativos no permitidos')
  const base = Math.round((totalCentavos * 10000) / (10000 + ivaBps))
  const iva  = totalCentavos - base
  return { base, iva, total: totalCentavos }
}
