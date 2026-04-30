import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Row, Col, Select, Spin, Typography, Space, Tag, message, Button, Avatar, Empty } from 'antd'
import { ArrowLeftOutlined, UserOutlined, ReloadOutlined } from '@ant-design/icons'
import { getMembers, getMemberById } from '../../api/member'
import { getRelationGraph } from '../../api/relation'
import { SpouseBind } from './SpouseBind'
import { ParentBind } from './ParentBind'
import { ChildBind } from './ChildBind'
import { SiblingReorder } from './SiblingReorder'
import type { MemberInfo } from '../../types'
import type { RelationGraph } from '../../api/relation'

const { Title, Text } = Typography

export function RelationManagePage() {
  const navigate = useNavigate()
  const [members, setMembers] = useState<MemberInfo[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null)
  const [member, setMember] = useState<MemberInfo | null>(null)
  const [graph, setGraph] = useState<RelationGraph | null>(null)
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)

  const fetchMembers = useCallback(async (keyword: string) => {
    if (!keyword) {
      setMembers([])
      return
    }
    setSearching(true)
    try {
      const res = await getMembers({ keyword, pageSize: 20 })
      setMembers(res.data.data.list)
    } catch {
      message.error('搜索族员失败')
    } finally {
      setSearching(false)
    }
  }, [])

  const fetchRelationGraph = useCallback(async (memberId: number) => {
    setLoading(true)
    try {
      const [memberRes, graphRes] = await Promise.all([
        getMemberById(memberId),
        getRelationGraph(memberId),
      ])
      setMember(memberRes.data.data)
      setGraph(graphRes.data.data)
    } catch {
      message.error('获取关系数据失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedMemberId) {
      fetchRelationGraph(selectedMemberId)
    } else {
      setMember(null)
      setGraph(null)
    }
  }, [selectedMemberId, fetchRelationGraph])

  const handleMemberChange = (value: number) => {
    setSelectedMemberId(value)
  }

  const handleRefresh = () => {
    if (selectedMemberId) {
      fetchRelationGraph(selectedMemberId)
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <Card style={{ marginBottom: 24 }}>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>
              返回首页
            </Button>
            <Title level={4} style={{ margin: 0 }}>亲属关系管理</Title>
          </Space>

          <div>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>选择族员：</Text>
            <Select
              showSearch
              placeholder="输入姓名搜索族员"
              filterOption={false}
              onSearch={fetchMembers}
              onChange={handleMemberChange}
              value={selectedMemberId}
              notFoundContent={searching ? <Spin size="small" /> : '无匹配结果'}
              style={{ width: 400 }}
              size="large"
              optionLabelProp="label"
              options={members.map((m) => ({
                value: m.memberId,
                label: `${m.name}（第${m.generation}代·${m.gender}）`,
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
          </div>
        </Space>
      </Card>

      {loading ? (
        <Card>
          <Spin size="large" style={{ display: 'flex', justifyContent: 'center', padding: 60 }} />
        </Card>
      ) : member && graph ? (
        <>
          <Card style={{ marginBottom: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <Space>
                <Avatar
                  size={48}
                  icon={<UserOutlined />}
                  style={{ backgroundColor: member.gender === '男' ? '#1677ff' : '#eb2f96' }}
                />
                <div>
                  <Title level={4} style={{ margin: 0 }}>{member.name}</Title>
                  <Space size={4}>
                    <Tag color={member.gender === '男' ? 'blue' : 'pink'}>{member.gender}</Tag>
                    <Text type="secondary">第{member.generation}代</Text>
                  </Space>
                </div>
              </Space>
              <Button icon={<ReloadOutlined />} onClick={handleRefresh}>
                刷新
              </Button>
            </Space>
          </Card>

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
              <SpouseBind member={member} spouse={graph.spouse} onRefresh={handleRefresh} />
            </Col>
            <Col xs={24} lg={12}>
              <ParentBind
                member={member}
                father={graph.father}
                mother={graph.mother}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <ChildBind member={member} children={graph.children} onRefresh={handleRefresh} />
            </Col>
            <Col xs={24} lg={12}>
              <SiblingReorder member={member} siblings={graph.siblings} onRefresh={handleRefresh} />
            </Col>
          </Row>
        </>
      ) : selectedMemberId ? (
        <Card>
          <Empty description="未找到该族员信息" />
        </Card>
      ) : (
        <Card>
          <Empty description="请在上方搜索并选择一个族员" />
        </Card>
      )}
    </div>
  )
}
