import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Card, Button, Space, Popconfirm, message, Tag, Typography } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, SortAscendingOutlined, TeamOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { getGenerations, createGeneration, updateGeneration, deleteGeneration, sortMembers } from '../../api/generation'
import type { GenerationRule } from '../../types'
import { GenerationForm } from './GenerationForm'

const { Title } = Typography

export function GenerationManagePage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<GenerationRule[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<GenerationRule | null>(null)
  const [confirmLoading, setConfirmLoading] = useState(false)
  const [sortingIds, setSortingIds] = useState<number[]>([])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getGenerations()
      setData(res.data.data)
    } catch {
      message.error('获取字辈列表失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleAdd = () => {
    setEditingRecord(null)
    setModalOpen(true)
  }

  const handleEdit = (record: GenerationRule) => {
    setEditingRecord(record)
    setModalOpen(true)
  }

  const handleDelete = async (genId: number) => {
    try {
      await deleteGeneration(genId)
      message.success('删除成功')
      fetchData()
    } catch {
      message.error('删除失败')
    }
  }

  const handleSort = async (genId: number) => {
    setSortingIds(prev => [...prev, genId])
    try {
      const res = await sortMembers(genId)
      message.success(`排序完成，共 ${res.data.data.length} 位族员`)
    } catch {
      message.error('排序失败')
    } finally {
      setSortingIds(prev => prev.filter(id => id !== genId))
    }
  }

  const handleModalSubmit = async (values: { generation: number; character: string; description?: string }) => {
    setConfirmLoading(true)
    try {
      if (editingRecord) {
        await updateGeneration(editingRecord.genId, values)
        message.success('更新成功')
      } else {
        await createGeneration(values)
        message.success('新增成功')
      }
      setModalOpen(false)
      setEditingRecord(null)
      fetchData()
    } catch {
      message.error(editingRecord ? '更新失败' : '新增失败')
    } finally {
      setConfirmLoading(false)
    }
  }

  const columns: ColumnsType<GenerationRule> = [
    {
      title: '世代编号',
      dataIndex: 'generation',
      key: 'generation',
      width: 120,
      sorter: (a, b) => a.generation - b.generation,
      render: (gen: number) => <Tag color="blue">第 {gen} 代</Tag>,
    },
    {
      title: '字辈用字',
      dataIndex: 'character',
      key: 'character',
      width: 120,
      render: (text: string) => (
        <span style={{ fontSize: 18, fontWeight: 600, color: '#d4380d' }}>{text}</span>
      ),
    },
    {
      title: '说明',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (val: string | undefined | null) => val || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 180,
      render: (val: string) => {
        const d = new Date(val)
        return d.toLocaleString('zh-CN')
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 300,
      render: (_: unknown, record: GenerationRule) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<TeamOutlined />}
            onClick={() => navigate(`/generations/${record.genId}/members`)}
          >
            查看成员
          </Button>
          <Button
            type="link"
            size="small"
            icon={<SortAscendingOutlined />}
            loading={sortingIds.includes(record.genId)}
            onClick={() => handleSort(record.genId)}
          >
            自动排序
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该字辈规则？"
            description="删除后无法恢复"
            onConfirm={() => handleDelete(record.genId)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>字辈管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增字辈
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="genId"
        loading={loading}
        pagination={false}
      />

      <GenerationForm
        open={modalOpen}
        editingRecord={editingRecord}
        confirmLoading={confirmLoading}
        onCancel={() => {
          setModalOpen(false)
          setEditingRecord(null)
        }}
        onSubmit={handleModalSubmit}
      />
    </Card>
  )
}