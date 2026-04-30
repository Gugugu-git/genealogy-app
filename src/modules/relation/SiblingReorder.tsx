import { useState } from 'react'
import {
  Card,
  Table,
  Button,
  Space,
  Tag,
  message,
  Typography,
  Empty,
  Modal,
  Tooltip,
} from 'antd'
import {
  SortAscendingOutlined,
  DragOutlined,
  SaveOutlined,
  ManOutlined,
  WomanOutlined,
} from '@ant-design/icons'
import { DndContext, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { DragEndEvent } from '@dnd-kit/core'
import type { ColumnsType } from 'antd/es/table'
import { reorderSiblings } from '../../api/relation'
import type { MemberInfo } from '../../types'

const { Text } = Typography

interface SiblingReorderProps {
  member: MemberInfo
  siblings: MemberInfo[]
  onRefresh: () => void
}

interface DraggableRowProps {
  'data-row-key': string
}

function DraggableRow(props: DraggableRowProps & React.HTMLAttributes<HTMLTableRowElement>) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props['data-row-key'],
  })

  const style: React.CSSProperties = {
    ...(props.style || {}),
    transform: CSS.Transform.toString(transform && { ...transform, scaleY: 1 }),
    transition,
    cursor: 'grab',
    ...(isDragging ? { position: 'relative' as const, zIndex: 9999, background: '#fafafa' } : {}),
  }

  return (
    <tr
      {...props}
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
    />
  )
}

export function SiblingReorder({ member, siblings, onRefresh }: SiblingReorderProps) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [dataSource, setDataSource] = useState<MemberInfo[]>([])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  )

  const handleOpen = () => {
    setDataSource([...siblings])
    setOpen(true)
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return

    const activeIndex = dataSource.findIndex((i) => i.memberId === active.id)
    const overIndex = dataSource.findIndex((i) => i.memberId === over.id)

    if (activeIndex === -1 || overIndex === -1) return

    const newData = [...dataSource]
    const [removed] = newData.splice(activeIndex, 1)
    newData.splice(overIndex, 0, removed!)
    setDataSource(newData)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await reorderSiblings({
        memberId: member.memberId,
        siblingIds: dataSource.map((s) => s.memberId),
      })
      message.success('排序保存成功')
      setOpen(false)
      onRefresh()
    } catch {
      message.error('排序保存失败')
    } finally {
      setSaving(false)
    }
  }

  const columns: ColumnsType<MemberInfo> = [
    {
      title: (
        <Space>
          <DragOutlined />
          <span>排序</span>
        </Space>
      ),
      key: 'drag',
      width: 60,
      render: () => <DragOutlined style={{ cursor: 'grab', color: '#999' }} />,
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '性别',
      dataIndex: 'gender',
      key: 'gender',
      render: (gender: string) => (
        <Tag icon={gender === '男' ? <ManOutlined /> : <WomanOutlined />} color={gender === '男' ? 'blue' : 'pink'}>
          {gender}
        </Tag>
      ),
    },
    {
      title: '世代',
      dataIndex: 'generation',
      key: 'generation',
      render: (gen: number) => `第${gen}代`,
    },
  ]

  if (siblings.length === 0) {
    return (
      <Card
        title={
          <Space>
            <SortAscendingOutlined />
            <span>排行调整</span>
          </Space>
        }
      >
        <Empty description="暂无兄弟姊妹" />
      </Card>
    )
  }

  return (
    <>
      <Card
        title={
          <Space>
            <SortAscendingOutlined />
            <span>排行调整</span>
          </Space>
        }
        extra={
          <Tooltip title="拖拽调整兄弟姊妹排行">
            <Button type="primary" icon={<SortAscendingOutlined />} onClick={handleOpen}>
              调整排行
            </Button>
          </Tooltip>
        }
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Text type="secondary">
            当前兄弟姊妹 {siblings.length} 人（不含本人）
          </Text>
          <div>
            {siblings.map((sibling, index) => (
              <Tag key={sibling.memberId} color={sibling.gender === '男' ? 'blue' : 'pink'}>
                {index + 1}. {sibling.name}
              </Tag>
            ))}
          </div>
        </Space>
      </Card>

      <Modal
        title={
          <Space>
            <SortAscendingOutlined />
            <span>拖拽调整兄弟姊妹排行</span>
          </Space>
        }
        open={open}
        onCancel={() => setOpen(false)}
        width={600}
        footer={
          <Space>
            <Button onClick={() => setOpen(false)}>取消</Button>
            <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} loading={saving}>
              保存排序
            </Button>
          </Space>
        }
      >
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <SortableContext items={dataSource.map((i) => i.memberId)} strategy={verticalListSortingStrategy}>
            <Table
              components={{ body: { row: DraggableRow } }}
              columns={columns}
              dataSource={dataSource}
              rowKey="memberId"
              pagination={false}
              size="small"
            />
          </SortableContext>
        </DndContext>
      </Modal>
    </>
  )
}
