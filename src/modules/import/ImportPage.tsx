import { useState, useCallback } from 'react'
import { Upload, Button, Card, Table, Typography, Tag, Space, message, Steps } from 'antd'
import { InboxOutlined, UploadOutlined, EyeOutlined, CheckOutlined } from '@ant-design/icons'
import type { UploadFile } from 'antd'
import { uploadTxt, previewTxt } from '../../api/import'
import type { ParsedMember, ParsedError, ImportResult as ImportResultType } from '../../api/import'
import { ErrorReport } from './ErrorReport'
import { ImportResult } from './ImportResult'

const { Title, Text } = Typography
const { Dragger } = Upload

type StepStatus = 'upload' | 'preview' | 'result'

export type { ParsedMember, ParsedError, ImportResultType }

export function ImportPage() {
  const [file, setFile] = useState<File | null>(null)
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const [currentStep, setCurrentStep] = useState<StepStatus>('upload')
  const [parsedMembers, setParsedMembers] = useState<ParsedMember[]>([])
  const [previewErrors, setPreviewErrors] = useState<ParsedError[]>([])
  const [importResult, setImportResult] = useState<ImportResultType | null>(null)
  const [loading, setLoading] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)

  const handleFileChange = useCallback((info: { fileList: UploadFile[] }) => {
    const latestFile = info.fileList[info.fileList.length - 1]
    if (latestFile) {
      setFile(latestFile.originFileObj as File)
    }
    setFileList(info.fileList.slice(-1))
    setCurrentStep('upload')
    setParsedMembers([])
    setPreviewErrors([])
    setImportResult(null)
  }, [])

  const handlePreview = useCallback(async () => {
    if (!file) {
      message.warning('请先选择文件')
      return
    }

    setPreviewLoading(true)
    try {
      const response = await previewTxt(file)
      const { data } = response.data
      setParsedMembers(data.members)
      setPreviewErrors(data.errors)
      setCurrentStep('preview')
      if (data.members.length === 0) {
        message.warning('未解析出任何族员记录，请检查文件格式')
      } else {
        message.success(`解析完成，共识别 ${data.members.length} 条族员记录`)
      }
    } catch (error) {
      message.error('预览失败: ' + (error instanceof Error ? error.message : '未知错误'))
    } finally {
      setPreviewLoading(false)
    }
  }, [file])

  const handleImport = useCallback(async () => {
    if (!file) {
      message.warning('请先选择文件')
      return
    }

    setLoading(true)
    try {
      const response = await uploadTxt(file)
      const { data } = response.data
      setImportResult(data)
      setCurrentStep('result')
      if (data.failCount === 0) {
        message.success(`成功导入 ${data.successCount} 条记录`)
      } else {
        message.warning(`导入完成，成功 ${data.successCount} 条，失败 ${data.failCount} 条`)
      }
    } catch (error) {
      message.error('导入失败: ' + (error instanceof Error ? error.message : '未知错误'))
    } finally {
      setLoading(false)
    }
  }, [file])

  const handleReset = useCallback(() => {
    setFile(null)
    setFileList([])
    setCurrentStep('upload')
    setParsedMembers([])
    setPreviewErrors([])
    setImportResult(null)
  }, [])

  const memberColumns = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 120,
      render: (name: string, record: ParsedMember) => (
        <Space>
          <Text strong>{name}</Text>
          <Tag color={record.gender === '男' ? 'blue' : 'pink'}>{record.gender}</Tag>
        </Space>
      ),
    },
    {
      title: '世代',
      dataIndex: 'generation',
      key: 'generation',
      width: 80,
      render: (gen: number) => <Text>第{gen}世</Text>,
    },
    {
      title: '配偶',
      dataIndex: 'spouseNames',
      key: 'spouseNames',
      width: 150,
      render: (names: string[]) =>
        names.length > 0 ? (
          <Space wrap>
            {names.map((name, i) => (
              <Tag key={i} color="purple">{name}</Tag>
            ))}
          </Space>
        ) : (
          <Text type="secondary">-</Text>
        ),
    },
    {
      title: '子女数',
      dataIndex: 'childrenCount',
      key: 'childrenCount',
      width: 80,
      render: (count: number) => (count > 0 ? <Text>{count}人</Text> : <Text type="secondary">-</Text>),
    },
    {
      title: '出生',
      dataIndex: 'birthDate',
      key: 'birthDate',
      width: 110,
      render: (date: string | null) => date || '-',
    },
    {
      title: '逝世',
      dataIndex: 'deathDate',
      key: 'deathDate',
      width: 110,
      render: (date: string | null) => date || '-',
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      ellipsis: true,
      render: (remark: string | null) => remark || '-',
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <Title level={3}>TXT 导入</Title>

      <Steps
        current={currentStep === 'upload' ? 0 : currentStep === 'preview' ? 1 : 2}
        style={{ marginBottom: 32 }}
        items={[
          { title: '上传文件', icon: <UploadOutlined /> },
          { title: '预览解析', icon: <EyeOutlined /> },
          { title: '导入结果', icon: <CheckOutlined /> },
        ]}
      />

      {currentStep === 'upload' && (
        <Card>
          <Dragger
            fileList={fileList}
            onChange={handleFileChange}
            beforeUpload={() => false}
            accept=".txt"
            maxCount={1}
          >
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">点击或拖拽 TXT 文件到此区域上传</p>
            <p className="ant-upload-hint">
              支持 .txt 格式的族谱数据文件，文件大小不超过 10MB
            </p>
          </Dragger>

          <div style={{ marginTop: 24, textAlign: 'center' }}>
            <Space size={16}>
              <Button
                icon={<EyeOutlined />}
                onClick={handlePreview}
                loading={previewLoading}
                disabled={!file}
                size="large"
              >
                预览解析结果
              </Button>
              <Button
                type="primary"
                icon={<UploadOutlined />}
                onClick={handleImport}
                loading={loading}
                disabled={!file}
                size="large"
              >
                确认导入
              </Button>
            </Space>
          </div>
        </Card>
      )}

      {currentStep === 'preview' && (
        <Card
          title={`解析结果（共 ${parsedMembers.length} 条族员记录）`}
          extra={
            <Space>
              <Button onClick={handleReset}>重新选择文件</Button>
              <Button
                type="primary"
                icon={<UploadOutlined />}
                onClick={handleImport}
                loading={loading}
                disabled={parsedMembers.length === 0}
              >
                确认导入
              </Button>
            </Space>
          }
        >
          <Table
            dataSource={parsedMembers}
            columns={memberColumns}
            rowKey={(record, index) => `${record.name}-${index}`}
            pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` }}
            size="small"
            bordered
            scroll={{ x: 800 }}
          />

          {previewErrors.length > 0 && <ErrorReport errors={previewErrors} />}
        </Card>
      )}

      {currentStep === 'result' && importResult && (
        <Card
          title="导入结果"
          extra={<Button onClick={handleReset}>继续导入</Button>}
        >
          <ImportResult result={importResult} />
        </Card>
      )}
    </div>
  )
}
