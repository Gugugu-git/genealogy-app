import { useState } from 'react'
import { Card, Select, Button, Space, Tag, message, Spin, Typography, Divider, Descriptions } from 'antd'
import { UserOutlined, ManOutlined, WomanOutlined } from '@ant-design/icons'
import { getMembers } from '../../api/member'
import { bindParent } from '../../api/relation'
import type { MemberInfo } from '../../types'

const { Text } = Typography

interface ParentBindProps {
  member: MemberInfo
  father: MemberInfo | null
  mother: MemberInfo | null
  onRefresh: () => void
}

export function ParentBind({ member, father, mother, onRefresh }: ParentBindProps) {
  const [fatherResults, setFatherResults] = useState<MemberInfo[]>([])
  const [motherResults, setMotherResults] = useState<MemberInfo[]>([])
  const [searchingFather, setSearchingFather] = useState(false)
  const [searchingMother, setSearchingMother] = useState(false)
  const [selectedFatherId, setSelectedFatherId] = useState<number | null>(null)
  const [selectedMotherId, setSelectedMotherId] = useState<number | null>(null)
  const [bindingFather, setBindingFather] = useState(false)
  const [bindingMother, setBindingMother] = useState(false)

  const handleSearchFather = async (value: string) => {
    if (!value) {
      setFatherResults([])
      return
    }
    setSearchingFather(true)
    try {
      const res = await getMembers({ keyword: value, gender: '男', pageSize: 10, generation: member.generation - 1 })
      setFatherResults(res.data.data.list)
    } catch {
      message.error('搜索失败')
    } finally {
      setSearchingFather(false)
    }
  }

  const handleSearchMother = async (value: string) => {
    if (!value) {
      setMotherResults([])
      return
    }
    setSearchingMother(true)
    try {
      const res = await getMembers({ keyword: value, gender: '女', pageSize: 10, generation: member.generation - 1 })
      setMotherResults(res.data.data.list)
    } catch {
      message.error('搜索失败')
    } finally {
      setSearchingMother(false)
    }
  }

  const handleBindFather = async () => {
    if (!selectedFatherId) {
      message.warning('请先选择父亲')
      return
    }
    setBindingFather(true)
    try {
      await bindParent({ memberId: member.memberId, parentId: selectedFatherId, role: 'father' })
      message.success('父亲绑定成功')
      setSelectedFatherId(null)
      setFatherResults([])
      onRefresh()
    } catch {
      message.error('父亲绑定失败')
    } finally {
      setBindingFather(false)
    }
  }

  const handleBindMother = async () => {
    if (!selectedMotherId) {
      message.warning('请先选择母亲')
      return
    }
    setBindingMother(true)
    try {
      await bindParent({ memberId: member.memberId, parentId: selectedMotherId, role: 'mother' })
      message.success('母亲绑定成功')
      setSelectedMotherId(null)
      setMotherResults([])
      onRefresh()
    } catch {
      message.error('母亲绑定失败')
    } finally {
      setBindingMother(false)
    }
  }

  return (
    <Card
      title={
        <Space>
          <UserOutlined />
          <span>父母管理</span>
        </Space>
      }
      style={{ height: '100%' }}
    >
      <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
        <Descriptions.Item label="父亲">
          {father ? (
            <Tag icon={<ManOutlined />} color="blue">{father.name}</Tag>
          ) : (
            <Text type="secondary">未设置</Text>
          )}
        </Descriptions.Item>
        <Descriptions.Item label="母亲">
          {mother ? (
            <Tag icon={<WomanOutlined />} color="pink">{mother.name}</Tag>
          ) : (
            <Text type="secondary">未设置</Text>
          )}
        </Descriptions.Item>
      </Descriptions>

      <Divider />

      <div style={{ marginBottom: 16 }}>
        <Text strong style={{ display: 'block', marginBottom: 8 }}>绑定父亲：</Text>
        {father ? (
          <Text type="secondary">已设置父亲，如需修改请先清除后重新绑定</Text>
        ) : (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Select
              showSearch
              placeholder="输入姓名搜索上辈男性族员"
              filterOption={false}
              onSearch={handleSearchFather}
              onChange={(value) => setSelectedFatherId(value)}
              value={selectedFatherId}
              notFoundContent={searchingFather ? <Spin size="small" /> : '无匹配结果'}
              style={{ width: '100%' }}
              optionLabelProp="label"
              options={fatherResults.map((m) => ({
                value: m.memberId,
                label: m.name,
                member: m,
              }))}
              optionRender={(option) => {
                const m = option.data.member as MemberInfo
                return (
                  <Space>
                    <Tag color="blue">男</Tag>
                    <Text>{m.name}</Text>
                    <Text type="secondary">第{m.generation}代</Text>
                  </Space>
                )
              }}
            />
            <Button
              type="primary"
              icon={<ManOutlined />}
              onClick={handleBindFather}
              loading={bindingFather}
              disabled={!selectedFatherId}
              block
            >
              绑定父亲
            </Button>
          </Space>
        )}
      </div>

      <Divider />

      <div>
        <Text strong style={{ display: 'block', marginBottom: 8 }}>绑定母亲：</Text>
        {mother ? (
          <Text type="secondary">已设置母亲，如需修改请先清除后重新绑定</Text>
        ) : (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Select
              showSearch
              placeholder="输入姓名搜索上辈女性族员"
              filterOption={false}
              onSearch={handleSearchMother}
              onChange={(value) => setSelectedMotherId(value)}
              value={selectedMotherId}
              notFoundContent={searchingMother ? <Spin size="small" /> : '无匹配结果'}
              style={{ width: '100%' }}
              optionLabelProp="label"
              options={motherResults.map((m) => ({
                value: m.memberId,
                label: m.name,
                member: m,
              }))}
              optionRender={(option) => {
                const m = option.data.member as MemberInfo
                return (
                  <Space>
                    <Tag color="pink">女</Tag>
                    <Text>{m.name}</Text>
                    <Text type="secondary">第{m.generation}代</Text>
                  </Space>
                )
              }}
            />
            <Button
              type="primary"
              icon={<WomanOutlined />}
              onClick={handleBindMother}
              loading={bindingMother}
              disabled={!selectedMotherId}
              block
            >
              绑定母亲
            </Button>
          </Space>
        )}
      </div>
    </Card>
  )
}
