import { Button, Dropdown, message } from 'antd'
import { DownloadOutlined, FilePdfOutlined } from '@ant-design/icons'
import { toPng, toJpeg } from 'html-to-image'
import type { MenuProps } from 'antd'

interface TreeExportProps {
  elementRef: React.RefObject<HTMLDivElement | null>
}

export function TreeExport({ elementRef }: TreeExportProps) {
  const handleExport = async (format: 'png' | 'jpeg') => {
    const el = elementRef.current
    if (!el) {
      message.error('导出失败，未找到树形结构')
      return
    }

    try {
      const filter = (node: Element) => {
        return node.tagName !== 'i'
      }

      let dataUrl: string
      if (format === 'png') {
        dataUrl = await toPng(el, {
          filter,
          backgroundColor: '#ffffff',
          pixelRatio: 2,
        })
      } else {
        dataUrl = await toJpeg(el, {
          filter,
          backgroundColor: '#ffffff',
          quality: 0.95,
          pixelRatio: 2,
        })
      }

      const link = document.createElement('a')
      link.download = `世系树_${new Date().toISOString().slice(0, 10)}.${format}`
      link.href = dataUrl
      link.click()
      message.success(`导出 ${format.toUpperCase()} 成功`)
    } catch {
      message.error('导出失败')
    }
  }

  const handleExportPDF = () => {
    const el = elementRef.current
    if (!el) {
      message.error('导出失败，未找到树形结构')
      return
    }

    el.setAttribute('data-print', 'true')

    const style = document.createElement('style')
    style.id = 'tree-print-style'
    style.textContent = `
      @media print {
        @page { margin: 1.5cm; }
        body { background: #fff !important; }
        .ant-card-head { display: none !important; }
        .ant-spin-spinning { display: none !important; }
        .ant-card-body { padding: 0 !important; }
        .ant-card { border: none !important; box-shadow: none !important; }
        [data-print] { min-height: auto !important; padding: 0 !important; }
      }
    `
    document.head.appendChild(style)

    const cleanup = () => {
      el.removeAttribute('data-print')
      const s = document.getElementById('tree-print-style')
      if (s) s.remove()
      window.removeEventListener('afterprint', cleanup)
    }

    window.addEventListener('afterprint', cleanup)
    window.print()

    setTimeout(() => {
      cleanup()
    }, 5000)
  }

  const items: MenuProps['items'] = [
    { key: 'png', label: '导出为 PNG', onClick: () => handleExport('png') },
    { key: 'jpeg', label: '导出为 JPEG', onClick: () => handleExport('jpeg') },
    { key: 'pdf', label: '导出为 PDF', icon: <FilePdfOutlined />, onClick: handleExportPDF },
  ]

  return (
    <Dropdown menu={{ items }} trigger={['click']}>
      <Button icon={<DownloadOutlined />}>
        导出
      </Button>
    </Dropdown>
  )
}
