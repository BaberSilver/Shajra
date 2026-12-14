import { Handle, Position, type NodeProps } from '@xyflow/react'

/**
 * One person. Parent links use the top/bottom handles, spouse links the
 * side handles, so couples sit side by side and children hang below.
 */
export function PersonNode({ data }: NodeProps) {
  return (
    <>
      <Handle id="top" type="target" position={Position.Top} />
      <Handle id="left" type="target" position={Position.Left} />
      <span className="node-label">
        {typeof data.photo === 'string' && <img className="node-photo" src={data.photo} alt="" draggable={false} />}
        {String(data.label)}
      </span>
      <Handle id="right" type="source" position={Position.Right} />
      <Handle id="bottom" type="source" position={Position.Bottom} />
    </>
  )
}
