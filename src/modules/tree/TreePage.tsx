import { useState, useEffect, useRef, useCallback } from 'react'
import { Card, Select, Spin, Modal, Descriptions, Tag, Empty, message, Button } from 'antd'
import { ApartmentOutlined, ZoomInOutlined, ZoomOutOutlined, FullscreenExitOutlined } from '@ant-design/icons'
import { getTree, getTreeByGeneration } from '../../api/tree'
import { getMemberById } from '../../api/member'
import { TreeNode } from './TreeNode'
import { TreeExport } from './TreeExport'
import type { TreeNode as TreeNodeType, MemberInfo } from '../../types'

export function TreePage() {
  const [treeData, setTreeData] = useState<TreeNodeType[]>([])
  const [generations, setGenerations] = useState<number[]>([])
  const [selectedGen, setSelectedGen] = useState<number | undefined>(undefined)
  const [loading, setLoading] = useState(true)
  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [detailMember, setDetailMember] = useState<MemberInfo | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const treeRef = useRef<HTMLDivElement | null>(null)

  const [zoom, setZoom] = useState(1)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0, startX: 0, startY: 0 })

  const loadTree = useCallback(async () => {
    setLoading(true)
    try {
      if (selectedGen !== undefined) {
        const res = await getTreeByGeneration(selectedGen)
        setTreeData(res.data.data.tree)
        setGenerations(res.data.data.generations)
      } else {
        const res = await getTree()
        setTreeData(res.data.data.tree)
        setGenerations(res.data.data.generations)
      }
    } catch {
      message.error('获取世系树失败')
    } finally {
      setLoading(false)
    }
  }, [selectedGen])

  useEffect(() => {
    loadTree()
  }, [loadTree])

  const handleNodeSelect = async (node: TreeNodeType) => {
    setDetailLoading(true)
    setDetailModalVisible(true)
    try {
      const res = await getMemberById(node.memberId)
      setDetailMember(res.data.data)
    } catch {
      message.error('获取成员详情失败')
    } finally {
      setDetailLoading(false)
    }
  }

  const handleGenChange = (value: number | undefined) => {
    setSelectedGen(value)
  }

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? -0.1 : 0.1
    setZoom(prev => Math.max(0.5, Math.min(2, prev + delta)))
  }, [])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return
    dragStart.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
      startX: e.clientX,
      startY: e.clientY,
    }
    setIsDragging(false)
  }, [position])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const dx = Math.abs(e.clientX - dragStart.current.startX)
    const dy = Math.abs(e.clientY - dragStart.current.startY)

    if (!isDragging) {
      if (dx > 3 || dy > 3) {
        setIsDragging(true)
      }
      return
    }

    setPosition({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    })
  }, [isDragging])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  const zoomIn = useCallback(() => {
    setZoom(prev => Math.min(2, +(prev + 0.2).toFixed(1)))
  }, [])

  const zoomOut = useCallback(() => {
    setZoom(prev => Math.max(0.5, +(prev - 0.2).toFixed(1)))
  }, [])

  const resetZoom = useCallback(() => {
    setZoom(1)
    setPosition({ x: 0, y: 0 })
  }, [])

  return (
    <Card
      title={
        <span>
          <ApartmentOutlined style={{ marginRight: 8 }} />
          世系树
        </span>
      }
      extra={
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <Button icon={<ZoomInOutlined />} onClick={zoomIn} size="small" title="放大" />
            <Button icon={<ZoomOutOutlined />} onClick={zoomOut} size="small" title="缩小" />
            <Button icon={<FullscreenExitOutlined />} onClick={resetZoom} size="small" title="重置缩放" />
            <span style={{ fontSize: 12, color: '#888', minWidth: 36, textAlign: 'center' }}>
              {Math.round(zoom * 100)}%
            </span>
          </div>
          <Select
            placeholder="全部世代"
            allowClear
            value={selectedGen}
            onChange={handleGenChange}
            style={{ width: 150 }}
            options={generations.map(g => ({
              label: `第 ${g} 代`,
              value: g,
            }))}
          />
          <TreeExport elementRef={treeRef} />
        </div>
      }
    >
      <Spin spinning={loading}>
        <div
          ref={treeRef}
          style={{
            overflow: 'hidden',
            position: 'relative',
            minHeight: 400,
            cursor: treeData.length > 0 ? (isDragging ? 'grabbing' : 'grab') : undefined,
            userSelect: isDragging ? 'none' : undefined,
          }}
          onWheel={treeData.length > 0 ? handleWheel : undefined}
          onMouseDown={treeData.length > 0 ? handleMouseDown : undefined}
          onMouseMove={treeData.length > 0 ? handleMouseMove : undefined}
          onMouseUp={treeData.length > 0 ? handleMouseUp : undefined}
          onMouseLeave={treeData.length > 0 ? handleMouseUp : undefined}
        >
          {treeData.length === 0 && !loading ? (
            <Empty description="暂无世系数据" />
          ) : (
            <div
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
              }}
            >
              {treeData.map(node => (
                <div key={node.memberId} style={{ marginBottom: 20 }}>
                  <div style={{
                    padding: '6px 16px',
                    marginBottom: 8,
                    background: '#fafafa',
                    borderRadius: 4,
                    borderLeft: '3px solid #1890ff',
                    fontWeight: 600,
                    fontSize: 14,
                    color: '#333',
                  }}>
                    第 {node.generation} 代
                  </div>
                  <TreeNode
                    node={node}
                    onSelect={handleNodeSelect}
                    defaultExpanded={true}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </Spin>

      <Modal
        title="族人详情"
        open={detailModalVisible}
        onCancel={() => {
          setDetailModalVisible(false)
          setDetailMember(null)
        }}
        footer={null}
        width={520}
      >
        <Spin spinning={detailLoading}>
          {detailMember && (
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="姓名">{detailMember.name}</Descriptions.Item>
              <Descriptions.Item label="性别">
                <Tag color={detailMember.gender === '男' ? 'blue' : 'pink'}>{detailMember.gender}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="世代">第 {detailMember.generation} 代</Descriptions.Item>
              <Descriptions.Item label="出生日期">{detailMember.birthDate || '-'}</Descriptions.Item>
              <Descriptions.Item label="逝世日期" span={2}>{detailMember.deathDate || '-'}</Descriptions.Item>
              <Descriptions.Item label="备注" span={2}>{detailMember.remark || '-'}</Descriptions.Item>
            </Descriptions>
          )}
        </Spin>
      </Modal>
    </Card>
  )
}
