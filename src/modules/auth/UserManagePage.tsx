import { useEffect, useState } from 'react'
import {
  Table,
  Card,
  Tag,
  Select,
  Button,
  message,
  Popconfirm,
  Space,
  Typography,
} from 'antd'
import { DeleteOutlined } from '@ant-design/icons'
import * as authApi from '../../api/auth'
import type { UserListItem } from '../../types'

const { Title } = Typography

const roleOptions = [
  { label: '管理员', value: 1 },
  { label: '编辑者', value: 2 },
  { label: '查看者', value: 3 },
]

export function UserManagePage() {
  const [users, setUsers] = useState<UserListItem[]>([])
  const [loading, setLoading] = useState(false)

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const response = await authApi.getUsers()
      setUsers(response.data)
    } catch {
      message.error('获取用户列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const handleRoleChange = async (userId: number, roleId: number) => {
    try {
      await authApi.updateUserRole(userId, roleId)
      message.success('角色更新成功')
      fetchUsers()
    } catch {
      message.error('角色更新失败')
    }
  }

  const handleDelete = async (userId: number) => {
    try {
      await authApi.deleteUser(userId)
      message.success('用户已禁用')
      fetchUsers()
    } catch {
      message.error('禁用用户失败')
    }
  }

  const columns = [
    {
      title: 'ID',
      dataIndex: 'userId',
      key: 'userId',
      width: 80,
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      width: 150,
    },
    {
      title: '角色',
      dataIndex: 'roleName',
      key: 'roleName',
      width: 120,
      render: (_: string, record: UserListItem) => (
        <Select
          defaultValue={record.roleId}
          style={{ width: 120 }}
          options={roleOptions}
          onChange={(value: number) => handleRoleChange(record.userId, value)}
        />
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: number) => (
        <Tag color={status === 1 ? 'green' : 'red'}>
          {status === 1 ? '启用' : '禁用'}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 180,
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: UserListItem) => (
        <Popconfirm
          title="确定禁用该用户？"
          onConfirm={() => handleDelete(record.userId)}
          okText="确定"
          cancelText="取消"
        >
          <Button
            type="link"
            danger
            icon={<DeleteOutlined />}
            disabled={record.status === 0}
          >
            禁用
          </Button>
        </Popconfirm>
      ),
    },
  ]

  return (
    <Card>
      <Space style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Title level={4} style={{ margin: 0 }}>用户管理</Title>
      </Space>
      <Table
        columns={columns}
        dataSource={users}
        rowKey="userId"
        loading={loading}
        pagination={{ pageSize: 10 }}
      />
    </Card>
  )
}
