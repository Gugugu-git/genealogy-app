import { useState } from 'react'
import { Tag, Tooltip } from 'antd'
import { ManOutlined, WomanOutlined, RightOutlined, DownOutlined } from '@ant-design/icons'
import type { TreeNode as TreeNodeType } from '../../types'

interface TreeNodeProps {
  node: TreeNodeType
  onSelect: (node: TreeNodeType) => void
  defaultExpanded?: boolean
}

export function TreeNode({ node, onSelect, defaultExpanded = false }: TreeNodeProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const hasChildren = node.children && node.children.length > 0

  const toggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation()
    setExpanded(!expanded)
  }

  return (
    <div style={{ marginLeft: 20, marginTop: 4 }}>
      <div
        onClick={() => onSelect(node)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          borderRadius: 6,
          cursor: 'pointer',
          border: '1px solid #d9d9d9',
          background: node.gender === '男' ? '#e6f7ff' : '#fff0f6',
          transition: 'all 0.2s',
          fontSize: 13,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.1)'
          e.currentTarget.style.borderColor = '#1890ff'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.boxShadow = 'none'
          e.currentTarget.style.borderColor = '#d9d9d9'
        }}
      >
        {hasChildren && (
          <span onClick={toggleExpand} style={{ fontSize: 10, color: '#999', cursor: 'pointer' }}>
            {expanded ? <DownOutlined /> : <RightOutlined />}
          </span>
        )}
        {node.gender === '男' ? (
          <ManOutlined style={{ color: '#1890ff' }} />
        ) : (
          <WomanOutlined style={{ color: '#eb2f96' }} />
        )}
        <Tooltip title={`第${node.generation}代 · ${node.gender}${node.spouse ? ` · 配偶: ${node.spouse.name}` : ''}`}>
          <span style={{ fontWeight: 500 }}>{node.name}</span>
        </Tooltip>
        <Tag style={{ fontSize: 10, lineHeight: '16px', padding: '0 4px', margin: 0 }}>
          {node.generation}代
        </Tag>
        {node.spouse && (
          <span style={{ color: '#999', fontSize: 12 }}>
            &({node.spouse.name})
          </span>
        )}
      </div>
      {expanded && hasChildren && (
        <div style={{ borderLeft: '1px dashed #d9d9d9', marginLeft: 12, paddingLeft: 8 }}>
          {node.children!.map(child => (
            <TreeNode
              key={child.memberId}
              node={child}
              onSelect={onSelect}
              defaultExpanded={false}
            />
          ))}
        </div>
      )}
    </div>
  )
}
