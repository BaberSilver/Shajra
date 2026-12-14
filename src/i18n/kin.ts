import type { TFunction } from 'i18next'
import type { KinDetail } from '../domain/relationEngine'

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const greats = (n: number) => 'great-'.repeat(Math.max(0, n))

/** Numbers to put into the wording of a far-out relative. */
function params(d: KinDetail): Record<string, string | number> {
  switch (d.key) {
    case 'ancestorMale':
    case 'ancestorFemale':
      return { n: d.up ?? 0, greats: greats((d.up ?? 0) - 2) }
    case 'descendantMale':
    case 'descendantFemale':
      return { n: d.down ?? 0, greats: greats((d.down ?? 0) - 2) }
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
