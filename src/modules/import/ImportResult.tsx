import { Card, Col, Row, Statistic, Typography } from 'antd'
import { CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'
import type { ImportResult as ImportResultType } from '../../api/import'
import { ErrorReport } from './ErrorReport'

const { Title } = Typography

interface ImportResultProps {
  result: ImportResultType
}

export function ImportResult({ result }: ImportResultProps) {
  return (
    <div style={{ marginTop: 24 }}>
      <Title level={4}>导入结果</Title>
      <Row gutter={16}>
        <Col span={8}>
          <Card>
            <Statistic
              title="总记录数"
              value={result.successCount + result.failCount}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="成功"
              value={result.successCount}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="失败"
              value={result.failCount}
              valueStyle={{ color: result.failCount > 0 ? '#ff4d4f' : '#52c41a' }}
              prefix={<CloseCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {result.errors.length > 0 && <ErrorReport errors={result.errors} />}
    </div>
  )
}
