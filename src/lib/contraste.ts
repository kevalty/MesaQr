function linearizar(c: number): number {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

function luminancia(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  if ([r, g, b].some(isNaN)) throw new Error(`Color inválido: ${hex}`)
  return 0.2126 * linearizar(r) + 0.7152 * linearizar(g) + 0.0722 * linearizar(b)
}

export function contrasteWCAG(hex1: string, hex2: string): number {
  const l1 = luminancia(hex1)
  const l2 = luminancia(hex2)
  const lighter = Math.max(l1, l2)
  const darker  = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

/** Devuelve el color de texto (#17233C o #FFFFFF) con mayor contraste sobre el fondo dado */
export function textoSobreFondo(bgHex: string): '#17233C' | '#FFFFFF' {
  const oscuro  = contrasteWCAG(bgHex, '#17233C')
  const claro   = contrasteWCAG(bgHex, '#FFFFFF')
  return claro >= oscuro ? '#FFFFFF' : '#17233C'
}

/** Lanza si el contraste es menor al mínimo WCAG AA */
export function validarContraste(bgHex: string, textHex: string, minRatio = 4.5): void {
  const ratio = contrasteWCAG(bgHex, textHex)
  if (ratio < minRatio) {
    throw new Error(
      `Contraste insuficiente: ${ratio.toFixed(2)}:1 entre ${bgHex} y ${textHex} (mínimo ${minRatio}:1)`
    )
  }
}
