export type TipoId = 'cedula' | 'ruc' | 'pasaporte'

export interface ResultadoValidacion {
  valido: boolean
  advertencia?: string  // avisa pero no bloquea (spec §7.3)
}

/** Cédula ecuatoriana: módulo 10 sobre los primeros 9 dígitos */
export function validarCedula(numero: string): ResultadoValidacion {
  const digits = numero.trim()
  if (!/^\d{10}$/.test(digits)) return { valido: false, advertencia: 'La cédula debe tener 10 dígitos.' }

  const provincia = parseInt(digits.slice(0, 2))
  if (provincia < 1 || provincia > 24) {
    return { valido: true, advertencia: 'Código de provincia inusual. Verifica en caja.' }
  }
  if (parseInt(digits[2]!) >= 6) {
    return { valido: true, advertencia: 'Tercer dígito fuera de rango. Verifica en caja.' }
  }

  const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2]
  let suma = 0
  for (let i = 0; i < 9; i++) {
    let val = parseInt(digits[i]!) * coeficientes[i]!
    if (val > 9) val -= 9
    suma += val
  }
  const verificador = (10 - (suma % 10)) % 10
  const digitoFinal = parseInt(digits[9]!)

  if (verificador !== digitoFinal) {
    // Advierte pero no bloquea: spec §7.3
    return { valido: true, advertencia: 'Dígito verificador no cuadra. Verifica el número en caja.' }
  }
  return { valido: true }
}

/** RUC ecuatoriano (persona natural: primeros 10 dígitos = cédula + 001) */
export function validarRuc(numero: string): ResultadoValidacion {
  const digits = numero.trim()
  if (!/^\d{13}$/.test(digits)) return { valido: false, advertencia: 'El RUC debe tener 13 dígitos.' }

  const tercerDigito = parseInt(digits[2]!)

  if (tercerDigito < 6) {
    // Persona natural: valida los primeros 10 como cédula
    const cedResult = validarCedula(digits.slice(0, 10))
    if (!cedResult.valido) return cedResult
    if (cedResult.advertencia) return { valido: true, advertencia: cedResult.advertencia }
    if (digits.slice(10) !== '001') {
      return { valido: true, advertencia: 'Establecimiento no es 001. Verifica en caja.' }
    }
  } else if (tercerDigito === 6 || tercerDigito === 9) {
    // Entidad pública o jurídica: solo validamos estructura
    // La verificación detallada requiere algoritmos distintos (spec: confírmala)
    return { valido: true, advertencia: 'RUC de entidad. Verifica el dígito verificador en caja.' }
  } else {
    return { valido: false, advertencia: 'Tercer dígito de RUC inválido.' }
  }

  return { valido: true }
}

export function validarIdentificacion(tipo: TipoId, numero: string): ResultadoValidacion {
  if (tipo === 'cedula')    return validarCedula(numero)
  if (tipo === 'ruc')       return validarRuc(numero)
  // Pasaporte: solo longitud mínima (documentos internacionales varían)
  if (numero.trim().length < 5) return { valido: false, advertencia: 'Número de pasaporte muy corto.' }
  return { valido: true }
}
