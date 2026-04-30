import { useEffect, useState } from 'react'
import {
  Card,
  Table,
  Button,
  Typography,
  Space,
  Tag,
  message,
  Modal,
  Input,
} from 'antd'
import { CloudUploadOutlined, ReloadOutlined } from '@ant-design/icons'
import { getBackups, createBackup } from '../../api/system'
import type { BackupLog } from '../../types'

const { Title } = Typography

export function BackupManagePage() {
  const [backups, setBackups] = useState<BackupLog[]>([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [backupName, setBackupName] = useState('')
  const [creating, setCreating] = useState(false)

  const fetchBackups = async () => {
    setLoading(true)
    try {
      const response = await getBackups()
      setBackups(response.data)
    } catch {
      message.error('获取备份列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBackups()
  }, [])

  const handleCreateBackup = async () => {
    if (!backupName.trim()) {
      message.warning('请输入备份名称')
      return
    }
    setCreating(true)
    try {
      const fileName = `${backupName.trim()}_${new Date().toISOString().slice(0, 10)}.bak`
      await createBackup({ fileName, fileSize: 0 })
      message.success('备份记录创建成功')
      setModalOpen(false)
      setBackupName('')
      fetchBackups()
    } catch {
      message.error('创建备份失败')
    } finally {
      setCreating(false)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '未知'
    const units = ['B', 'KB', 'MB', 'GB']
    let size = bytes
    let unitIndex = 0
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024
      unitIndex++
    }
    return `${size.toFixed(2)} ${units[unitIndex]}`
  }

  const columns = [
    {
      title: '备份ID',
      dataIndex: 'backupId',
      key: 'backupId',
      width: 80,
    },
    {
      title: '文件名',
      dataIndex: 'fileName',
      key: 'fileName',
      width: 300,
      ellipsis: true,
    },
    {
      title: '文件大小',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: 120,
      render: (size: number) => formatFileSize(size),
    },
    {
      title: '操作人',
      dataIndex: 'operatorName',
      key: 'operatorName',
      width: 120,
      render: (name: string | undefined) => name || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 180,
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '状态',
      key: 'status',
      width: 100,
      render: () => <Tag color="green">已完成</Tag>,
    },
  ]

  return (
    <Card>
      <Space style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Title level={4} style={{ margin: 0 }}>备份管理</Title>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchBackups} loading={loading}>
            刷新
          </Button>
          <Button type="primary" icon={<CloudUploadOutlined />} onClick={() => setModalOpen(true)}>
            创建备份
          </Button>
        </Space>
      </Space>
      <Table
        columns={columns}
        dataSource={backups}
        rowKey="backupId"
        loading={loading}
        pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条` }}
      />
      <Modal
        title="创建备份"
        open={modalOpen}
        onOk={handleCreateBackup}
        onCancel={() => {
          setModalOpen(false)
          setBackupName('')
        }}
        confirmLoading={creating}
        okText="创建"
        cancelText="取消"
      >
        <div style={{ padding: '16px 0' }}>
          <div style={{ marginBottom: 8 }}>备份名称</div>
          <Input
            placeholder="请输入备份名称"
            value={backupName}
            onChange={(e) => setBackupName(e.target.value)}
          />
        </div>
      </Modal>
    </Card>
  )
}
