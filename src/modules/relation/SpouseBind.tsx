import { useState } from 'react'
import { Card, Select, Button, Space, Tag, message, Spin, Avatar, Typography, Divider, Empty, Popconfirm } from 'antd'
import { UserOutlined, LinkOutlined, DisconnectOutlined, SearchOutlined } from '@ant-design/icons'
import { getMembers } from '../../api/member'
import { bindSpouse, unbindSpouse } from '../../api/relation'
import type { MemberInfo } from '../../types'

const { Text, Title } = Typography

interface SpouseBindProps {
  member: MemberInfo
  spouse: MemberInfo | null
  onRefresh: () => void
}

export function SpouseBind({ member, spouse, onRefresh }: SpouseBindProps) {
  const [searchResults, setSearchResults] = useState<MemberInfo[]>([])
  const [searching, setSearching] = useState(false)
  const [selectedSpouseId, setSelectedSpouseId] = useState<number | null>(null)
  const [binding, setBinding] = useState(false)
  const [unbinding, setUnbinding] = useState(false)

  const handleSearch = async (value: string) => {
    if (!value) {
      setSearchResults([])
      return
    }
    setSearching(true)
    try {
      const res = await getMembers({ keyword: value, pageSize: 10 })
      setSearchResults(
        res.data.data.list.filter(
          (m) => m.memberId !== member.memberId && m.generation === member.generation,
        ),
      )
    } catch {
      message.error('搜索失败')
    } finally {
      setSearching(false)
    }
  }

  const handleBind = async () => {
    if (!selectedSpouseId) {
      message.warning('请先选择配偶')
      return
    }
    setBinding(true)
    try {
      await bindSpouse({ memberId: member.memberId, spouseId: selectedSpouseId })
      message.success('配偶绑定成功')
      setSelectedSpouseId(null)
      setSearchResults([])
      onRefresh()
    } catch {
      message.error('配偶绑定失败')
    } finally {
      setBinding(false)
    }
  }

  const handleUnbind = async () => {
    setUnbinding(true)
    try {
      await unbindSpouse(member.memberId)
      message.success('配偶已解除')
      onRefresh()
    } catch {
      message.error('解除配偶失败')
    } finally {
      setUnbinding(false)
    }
  }

  return (
    <Card
      title={
        <Space>
          <LinkOutlined />
          <span>配偶管理</span>
        </Space>
      }
      style={{ height: '100%' }}
    >
      {spouse ? (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <Avatar size={64} icon={<UserOutlined />} style={{ backgroundColor: spouse.gender === '男' ? '#1677ff' : '#eb2f96' }} />
          <Title level={5} style={{ marginTop: 12, marginBottom: 4 }}>{spouse.name}</Title>
          <Tag color={spouse.gender === '男' ? 'blue' : 'pink'}>{spouse.gender}</Tag>
          <div style={{ marginTop: 8 }}>
            <Text type="secondary">第{spouse.generation}代</Text>
          </div>
          <Divider />
          <Popconfirm
            title="确定解除配偶关系？"
            onConfirm={handleUnbind}
            okText="确定"
            cancelText="取消"
          >
            <Button danger icon={<DisconnectOutlined />} loading={unbinding}>
              解除配偶
            </Button>
          </Popconfirm>
        </div>
      ) : (
        <div>
          <Empty description="暂无配偶" style={{ marginBottom: 16 }} />
          <Divider />
          <div style={{ marginBottom: 12 }}>
            <Text strong>搜索并绑定配偶：</Text>
          </div>
          <Select
            showSearch
            placeholder="输入姓名搜索同辈族员"
            filterOption={false}
            onSearch={handleSearch}
            onChange={(value) => setSelectedSpouseId(value)}
            value={selectedSpouseId}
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
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={handleBind}
            loading={binding}
            disabled={!selectedSpouseId}
            block
            style={{ marginTop: 12 }}
          >
            绑定配偶
          </Button>
        </div>
      )}
    </Card>
  )
}
