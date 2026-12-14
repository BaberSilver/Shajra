import type { TFunction } from 'i18next'
import type { KinDetail } from '../domain/relationEngine'

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const ORDINALS = ['', '1st', '2nd', '3rd']
const ordinal = (n: number) => ORDINALS[n] ?? `${n}th`
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const greats = (n: number) => 'great-'.repeat(Math.max(0, n))

/** Numbers to put into the wording of a far-out relative. */
function params(d: KinDetail): Record<string, string | number> {
  const up = d.up ?? 0
  const down = d.down ?? 0
  switch (d.key) {
    case 'ancestorMale':
    case 'ancestorFemale':
      return { n: up, greats: greats(up - 2) }
    case 'descendantMale':
    case 'descendantFemale':
      return { n: down, greats: greats(down - 2) }
    case 'distantUncleMale':
    case 'distantUncleFemale':
      return { n: up - 1, greats: greats(up - 3) }
    case 'distantNephewMale':
    case 'distantNephewFemale':
      return { n: down - 1, greats: greats(down - 3) }
    case 'cousinDegree':
    case 'cousinRemoved':
      return {
        degree: d.degree ?? 0,
        ordinal: ordinal(d.degree ?? 0),
        removed: d.removed ?? 0,
        times: times(d.removed ?? 0),
      }
    default:
      return {}
  }
}

/** The wording of a relation in the interface language (or `lng`, to show the other one). */
export function kinLabel(t: TFunction, detail: KinDetail, lng?: string): string {
  const relation = detail.of ? lowerFirst(kinLabel(t, detail.of, lng)) : undefined
  const label = t(`kin.${detail.key}`, { lng, ...params(detail), ...(relation && { relation }) })
  return upperFirst(label)
}
