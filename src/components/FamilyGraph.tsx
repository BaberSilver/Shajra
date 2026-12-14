import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import {
  Background,
  Controls,
  ReactFlow,
  useReactFlow,
  type Edge,
  type Node,
  type OnNodesChange,
  type XYPosition,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useTranslation } from 'react-i18next'
import { layoutFamily } from '../domain/layout'
import { findPath } from '../domain/relationEngine'
import { useDisplayName } from '../hooks/useDisplayName'
import { useFamilyStore } from '../store/useFamilyStore'
import { useSelectionStore } from '../store/useSelectionStore'
import { useSettingsStore } from '../store/useSettingsStore'
import { useShortcuts } from '../hooks/useShortcuts'
import { PersonNode } from './PersonNode'

const NODE_TYPES = { person: PersonNode }

const pairKey = (a: string, b: string) => [a, b].sort().join('|')

/** Space to keep clear of the answer card (top) and search bar (bottom), measured from the page. */
function overlayPadding() {
  const gap = 16
  const graph = document.querySelector('.graph')?.getBoundingClientRect()
  const finder = document.querySelector('.finder')?.getBoundingClientRect()
  const answer = document.querySelector('.answer')?.getBoundingClientRect()
  const top = graph && answer ? answer.bottom - graph.top + gap : gap
  const bottom = graph && finder ? graph.bottom - finder.top + gap : gap
  const px = (n: number): `${number}px` => `${Math.round(n)}px`
  return { top: px(top), bottom: px(bottom), left: px(gap), right: px(gap) }
}

/** Zooms to the path from "me" to whoever is selected, clear of the search bar and answer card. */
function FitToPath({ order, selectedId }: { order: string[]; selectedId: string | null }) {
  const { fitView } = useReactFlow()
  // Reads the latest path without re-running the effect when it changes (for example after a drag).
  const fit = useEffectEvent(() => {
    if (order.length === 0) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    void fitView({
      nodes: order.map((id) => ({ id })),
      padding: overlayPadding(),
      maxZoom: 1.1,
      duration: reduceMotion ? 0 : 400,
    })
  })
  useEffect(() => {
    if (selectedId) fit()
  }, [selectedId])
  return null
}

/** + / - / 0 zoom the tree; it lives inside ReactFlow to reach the viewport. */
function ZoomShortcuts() {
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  useShortcuts({
    zoomIn: () => void zoomIn(),
    zoomOut: () => void zoomOut(),
    fit: () => void fitView({ padding: 0.35, maxZoom: 1.1 }),
  })
  return null
}

export function FamilyGraph() {
  const { t } = useTranslation()
  const nameOf = useDisplayName()
  const { people, relations, movePeople } = useFamilyStore()
  const { meId, theme } = useSettingsStore()
  const { selectedId, select, markMode, marked, toggleMark, setMarked } = useSelectionStore()
  /** True while a selection rectangle is being dragged; only then do React Flow's selection changes mark people. */
  const boxing = useRef(false)
  /** Where nodes are while being dragged; saved to the database on release. */
  const [dragging, setDragging] = useState<Record<string, XYPosition>>({})
  const [sizes, setSizes] = useState<Record<string, { width: number; height: number }>>({})


  /** People and links on the way from "me" to the selected person. */
  const path = useMemo(() => {
    const ids = new Set<string>()
    const links = new Set<string>()
    const order: string[] = []
    if (!meId || !selectedId || meId === selectedId) return { ids, links, order }
    const hops = findPath(meId, selectedId, people, relations)
    if (!hops) return { ids, links, order }
    let previous = meId
    ids.add(meId)
    order.push(meId)
    for (const hop of hops) {
      ids.add(hop.person.id)
      order.push(hop.person.id)
      links.add(pairKey(previous, hop.person.id))
      previous = hop.person.id
    }
    return { ids, links, order }
  }, [meId, selectedId, people, relations])

  /** Automatic layout, overridden by any position the user saved by dragging. */
  const positions = useMemo(() => {
    const placed = new Map<string, XYPosition>()
    const automatic = new Map(layoutFamily(people, relations).map((p) => [p.id, p]))
    for (const p of people) {
      const auto = automatic.get(p.id)
      placed.set(p.id, p.x !== undefined && p.y !== undefined ? { x: p.x, y: p.y } : { x: auto?.x ?? 0, y: auto?.y ?? 0 })
    }
    return placed
  }, [people, relations])

  const nodes = useMemo<Node[]>(
    () =>
      people.map((p) => ({
        id: p.id,
        type: 'person',
        position: dragging[p.id] ?? positions.get(p.id) ?? { x: 0, y: 0 },
        measured: sizes[p.id],
        // Marked people are React Flow's selection, so dragging one drags the whole group.
        selected: marked.includes(p.id),
        data: { label: nameOf(p), photo: p.photo },
        ariaLabel: nameOf(p),
        className: [
          'node',
          `node-${p.gender}`,
          p.id === meId && 'node-me',
          path.ids.has(p.id) && 'node-path',
          p.id === selectedId && 'node-selected',
          marked.includes(p.id) && 'node-marked',
        ]
          .filter(Boolean)
          .join(' '),
      })),
    [people, positions, dragging, nameOf, meId, selectedId, marked, path, sizes],
  )

  const edges = useMemo<Edge[]>(
    () =>
      relations.filter((r) => r.type !== 'elder').map((r) => {
        const onPath = path.links.has(pairKey(r.from, r.to))
        const base = { id: r.id, source: r.from, target: r.to, type: 'smoothstep' }
        const className = `${r.type === 'spouse' ? 'edge-spouse' : 'edge-parent'}${onPath ? ' edge-path' : ''}`
        if (r.type === 'parent') {
          return { ...base, className, sourceHandle: 'bottom', targetHandle: 'top' }
        }
        // Spouses: leave from the side that faces the partner.
        const x = (id: string) => (dragging[id] ?? positions.get(id))?.x ?? 0
        const fromIsLeft = x(r.from) <= x(r.to)
        return {
          ...base,
          className,
          source: fromIsLeft ? r.from : r.to,
          target: fromIsLeft ? r.to : r.from,
          sourceHandle: 'right',
          targetHandle: 'left',
        }
      }),
    [relations, positions, dragging, path],
  )

  const onNodesChange: OnNodesChange = (changes) => {
    const boxed = new Set(marked)
    let boxChanged = false
    for (const change of changes) {
      if (change.type === 'select' && boxing.current) {
        boxChanged = true
        if (change.selected) boxed.add(change.id)
        else boxed.delete(change.id)
      }
      if (change.type === 'position' && change.position) {
        const { id, position } = change
        setDragging((current) => ({ ...current, [id]: position }))
      }
      if(change.type === 'dimensions' && change.dimensions) {
        const { id, dimensions } = change
        setSizes((s)=> ({ ...s, [id]: dimensions }))
      }
    }
    if (boxChanged) setMarked([...boxed])
  }

  const onNodeDragStop = async (_: unknown, node: Node, moved: Node[]) => {
    const group = moved.length > 0 ? moved : [node]
    await movePeople(group.map((n) => ({ id: n.id, x: n.position.x, y: n.position.y })))
    setDragging((current) => {
      const next = { ...current }
      for (const n of group) delete next[n.id]
      return next
    })
  }

  // In "select several" mode, or with Shift/Ctrl/Cmd held, a click marks the person instead of showing the relation.
  const onNodeClick = (event: React.MouseEvent, node: Node) => {
    if (markMode || event.shiftKey || event.ctrlKey || event.metaKey) toggleMark(node.id)
    else select(node.id)
  }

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
        // Drag a rectangle to mark people: always with Shift held, and without it in "select several" mode
        // (then the tree is moved with the right/middle mouse button, or two fingers on a touch screen).
        selectionOnDrag={markMode}
        panOnDrag={markMode ? [1, 2] : true}
        onSelectionStart={() => { boxing.current = true }}
        onSelectionEnd={() => { boxing.current = false }}
        onNodesChange={onNodesChange}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={onNodeClick}
        onPaneClick={() => select(null)}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={28} size={1.5} />
        <ZoomShortcuts />
        <FitToPath order={path.order} selectedId={selectedId} />
        <Controls position="bottom-right" showInteractive={false} />
      </ReactFlow>
    </section>
  )
}
