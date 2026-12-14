import { useMemo } from 'react'
import { Background, Controls, ReactFlow, type Edge, type Node } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useTranslation } from 'react-i18next'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSettingsStore } from '../store/useSettingsStore'
import { layoutFamily } from '../domain/layout'

export function FamilyGraph() {
  const { t } = useTranslation()
  const { people, relations } = useFamilyStore()
  const { meId, theme } = useSettingsStore()

  const nodes = useMemo<Node[]>(() => {
    const positions = new Map(layoutFamily(people, relations).map((p) => [p.id, p]))
    return people.map((p) => ({
      id: p.id,
      position: { x: positions.get(p.id)?.x ?? 0, y: positions.get(p.id)?.y ?? 0 },
      data: { label: p.name },
      className: `node node-${p.gender}${p.id === meId ? ' node-me' : ''}`,
      draggable: true,
    }))
  }, [people, relations, meId])

  const edges = useMemo<Edge[]>(
    () =>
      relations.map((r) => ({
        id: r.id,
        source: r.from,
        target: r.to,
        className: r.type === 'spouse' ? 'edge-spouse' : 'edge-parent',
        animated: r.type === 'spouse',
      })),
    [relations],
  )

  return (
    <section className="graph" aria-label={t('graph.title')}>
      {people.length === 0 && <p className="empty">{t('person.empty')}</p>}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        colorMode={theme}
        fitView
        nodesConnectable={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </section>
  )
}
