import { useState } from 'react'
import { Card, Select, Button, Space, Tag, message, Spin, Typography, Divider, Empty, Table } from 'antd'
import { UserOutlined, ManOutlined, WomanOutlined, PlusOutlined } from '@ant-design/icons'
import { getMembers } from '../../api/member'
import { bindChild } from '../../api/relation'
import type { MemberInfo } from '../../types'
import type { ColumnsType } from 'antd/es/table'

const { Text } = Typography

interface ChildBindProps {
  member: MemberInfo
  children: MemberInfo[]
  onRefresh: () => void
}

export function ChildBind({ member, children, onRefresh }: ChildBindProps) {
  const [searchResults, setSearchResults] = useState<MemberInfo[]>([])
  const [searching, setSearching] = useState(false)
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null)
  const [selectedRole, setSelectedRole] = useState<'father' | 'mother'>('father')
  const [binding, setBinding] = useState(false)

  const handleSearch = async (value: string) => {
    if (!value) {
      setSearchResults([])
      return
    }
    setSearching(true)
    try {
      const res = await getMembers({ keyword: value, pageSize: 10, generation: member.generation + 1 })
      setSearchResults(res.data.data.list)
    } catch {
      message.error('搜索失败')
    } finally {
      setSearching(false)
    }
  }

  const handleBind = async () => {
    if (!selectedChildId) {
      message.warning('请先选择子女')
      return
    }
    setBinding(true)
    try {
      await bindChild({ memberId: member.memberId, childId: selectedChildId, role: selectedRole })
      message.success('子女绑定成功')
      setSelectedChildId(null)
      setSearchResults([])
      onRefresh()
    } catch {
      message.error('子女绑定失败')
    } finally {
      setBinding(false)
    }
  }

  const columns: ColumnsType<MemberInfo> = [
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
        <Tag color={gender === '男' ? 'blue' : 'pink'}>{gender}</Tag>
      ),
    },
    {
      title: '关系',
      key: 'relation',
      render: (_: unknown, record: MemberInfo) => {
        const isFather = record.fatherId === member.memberId
        const isMother = record.motherId === member.memberId
        if (isFather && isMother) return <Tag>父母</Tag>
        if (isFather) return <Tag color="blue">父亲</Tag>
        if (isMother) return <Tag color="pink">母亲</Tag>
        return '-'
      },
    },
  ]

  return (
    <Card
      title={
        <Space>
          <UserOutlined />
          <span>子女管理</span>
        </Space>
      }
      style={{ height: '100%' }}
    >
      <Text strong style={{ display: 'block', marginBottom: 12 }}>当前子女列表：</Text>
      {children.length > 0 ? (
        <Table
          columns={columns}
          dataSource={children}
          rowKey="memberId"
          pagination={false}
          size="small"
        />
      ) : (
        <Empty description="暂无子女" />
      )}

      <Divider />

      <Text strong style={{ display: 'block', marginBottom: 8 }}>绑定子女：</Text>
      <Space direction="vertical" style={{ width: '100%' }}>
        <Select
          showSearch
          placeholder="输入姓名搜索下辈族员"
          filterOption={false}
          onSearch={handleSearch}
          onChange={(value) => setSelectedChildId(value)}
          value={selectedChildId}
          notFoundContent={searching ? <Spin size="small" /> : '无匹配结果'}
          style={{ width: '100%' }}
          optionLabelProp="label"
          options={searchResults.map((m) => ({
            value: m.memberId,
            label: m.name,
            member: m,
          }))}
          optionRender={(option) => {
            const m = option.data.member as MemberInfo
            return (
              <Space>
                <Tag color={m.gender === '男' ? 'blue' : 'pink'}>{m.gender}</Tag>
                <Text>{m.name}</Text>
                <Text type="secondary">第{m.generation}代</Text>
              </Space>
            )
          }}
        />
        <Space>
          <Button
            type={selectedRole === 'father' ? 'primary' : 'default'}
            icon={<ManOutlined />}
            onClick={() => setSelectedRole('father')}
          >
            作为父亲
          </Button>
          <Button
            type={selectedRole === 'mother' ? 'primary' : 'default'}
            icon={<WomanOutlined />}
            onClick={() => setSelectedRole('mother')}
          >
            作为母亲
          </Button>
        </Space>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleBind}
          loading={binding}
          disabled={!selectedChildId}
          block
        >
          绑定子女
        </Button>
      </Space>
    </Card>
  )
}
