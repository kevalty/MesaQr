const fmt = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })

export function formatearDinero(centavos: number): string {
  return fmt.format(centavos / 100)
}

export function centavosADisplay(centavos: number): string {
  const str = fmt.format(centavos / 100)
  // Intl en es-EC puede usar . o , según el entorno; normalizar a coma decimal
  return str.replace('.', ',').replace('USD ', '$').replace('US$', '$')
}
