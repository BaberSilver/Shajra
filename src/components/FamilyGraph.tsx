import { useMemo } from 'react'
import { Background, Controls, ReactFlow, type Edge, type Node } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useTranslation } from 'react-i18next'
import { layoutFamily } from '../domain/layout'
import { findPath } from '../domain/relationEngine'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSelectionStore } from '../store/useSelectionStore'
import { useSettingsStore } from '../store/useSettingsStore'
import { PersonNode } from './PersonNode'

const NODE_TYPES = { person: PersonNode }

const pairKey = (a: string, b: string) => [a, b].sort().join('|')

export function FamilyGraph() {
  const { t } = useTranslation()
  const { people, relations } = useFamilyStore()
  const { meId, theme } = useSettingsStore()
  const { selectedId, select } = useSelectionStore()

  /** People and links on the way from "me" to the selected person. */
  const path = useMemo(() => {
    const ids = new Set<string>()
    const links = new Set<string>()
    if (!meId || !selectedId || meId === selectedId) return { ids, links }
    const hops = findPath(meId, selectedId, people, relations)
    if (!hops) return { ids, links }
    let previous = meId
    ids.add(meId)
    for (const hop of hops) {
      ids.add(hop.person.id)
      links.add(pairKey(previous, hop.person.id))
      previous = hop.person.id
    }
    return { ids, links }
  }, [meId, selectedId, people, relations])

  const positions = useMemo(
    () => new Map(layoutFamily(people, relations).map((p) => [p.id, p])),
    [people, relations],
  )

  const nodes = useMemo<Node[]>(
    () =>
      people.map((p) => ({
        id: p.id,
        type: 'person',
        position: { x: positions.get(p.id)?.x ?? 0, y: positions.get(p.id)?.y ?? 0 },
        data: { label: p.name },
        ariaLabel: p.name,
        className: [
          'node',
          `node-${p.gender}`,
          p.id === meId && 'node-me',
          path.ids.has(p.id) && 'node-path',
          p.id === selectedId && 'node-selected',
        ]
          .filter(Boolean)
          .join(' '),
      })),
    [people, positions, meId, selectedId, path],
  )

  const edges = useMemo<Edge[]>(
    () =>
      relations.map((r) => {
        const onPath = path.links.has(pairKey(r.from, r.to))
        const base = { id: r.id, source: r.from, target: r.to, type: 'smoothstep' }
        const className = `${r.type === 'spouse' ? 'edge-spouse' : 'edge-parent'}${onPath ? ' edge-path' : ''}`
        if (r.type === 'parent') {
          return { ...base, className, sourceHandle: 'bottom', targetHandle: 'top' }
        }
        // Spouses: leave from the side that faces the partner.
        const fromIsLeft = (positions.get(r.from)?.x ?? 0) <= (positions.get(r.to)?.x ?? 0)
        return {
          ...base,
          className,
          source: fromIsLeft ? r.from : r.to,
          target: fromIsLeft ? r.to : r.from,
          sourceHandle: 'right',
          targetHandle: 'left',
        }
      }),
    [relations, positions, path],
  )

  return (
    <section className="graph" aria-label={t('graph.title')}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        className={theme}
        fitView
        fitViewOptions={{ padding: 0.35, maxZoom: 1.1 }}
        nodesConnectable={false}
        onNodeClick={(_, node) => select(node.id)}
        onPaneClick={() => select(null)}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={28} size={1.5} />
        <Controls position="bottom-right" showInteractive={false} />
      </ReactFlow>
    </section>
  )
}
