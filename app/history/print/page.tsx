'use client'

import { useEffect, useState } from 'react'
import TotalWarehousesPreviewPrintFile from '../total-warehouses-form/preview-print-file'
import LabWarehousePreviewPrintFile from '../lab-warehouse-form/preview-print-file'
import { RowData } from '../models/row-data'

// Trang in phiếu xuất kho (mở ở tab mới từ trang history)
// Dữ liệu được truyền qua sessionStorage key 'release-form'
export default function HistoryPrintPage() {
  const [rows, setRows] = useState<RowData[] | null>(null)
  const [releaseType, setReleaseType] = useState('tat-ca')
  
  useEffect(() => {
    setReleaseType(sessionStorage.getItem('release-type') ?? 'tat-ca')
    // ...existing rows loading...
  }, [])

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('release-form')
      if (!raw) { setRows([]); return }
      const parsed = JSON.parse(raw)
      setRows(Array.isArray(parsed) ? parsed : [])
    } catch {
      setRows([])
    }
  }, [])

  if (rows === null) {
    return <div className="flex items-center justify-center h-screen">Đang tải phiếu...</div>
  }

  if (rows.length === 0) {
    return (
      <div className="flex items-center justify-center h-screen text-gray-500">
        Không có dữ liệu để in. Vui lòng quay lại trang Lịch Sử Kho và bấm &quot;Xuất Phiếu Kho&quot;.
      </div>
    )
  }

  return releaseType === 'lab' ? <LabWarehousePreviewPrintFile rows={rows} /> : <TotalWarehousesPreviewPrintFile rows={rows} />
}
