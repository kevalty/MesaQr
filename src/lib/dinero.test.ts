import { describe, it, expect } from 'vitest'
import { formatearDinero, centavosADisplay } from './dinero'

describe('dinero', () => {
  it('formatea centavos a display', () => {
    expect(centavosADisplay(450)).toBe('$4,50')
    expect(centavosADisplay(1750)).toBe('$17,50')
    expect(centavosADisplay(90)).toBe('$0,90')
  })

  it('formatea con Intl', () => {
    expect(formatearDinero(450)).toMatch(/4[,.]50/)
  })
})
