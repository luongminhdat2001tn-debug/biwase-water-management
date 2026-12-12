import React, { useState } from 'react';
import { RowData } from '../models/row-data';

// Định dạng số kiểu Việt Nam
const formatQty = (value: number, minDigits = 2) =>
    value.toLocaleString('vi-VN', { minimumFractionDigits: minDigits, maximumFractionDigits: 2 });

const PreviewPrintFile: React.FC<{ rows: RowData[] }> = ({ rows }) => {
    const [zoomLevel, setZoomLevel] = useState<number>(1);
    const year = new Date().getFullYear();
    const total = rows.reduce((sum, row) => sum + (Number(row.qty) || 0), 0);

    const zoomIn = () => {
        if (zoomLevel < 1.6) setZoomLevel(prev => prev + 0.1);
    };

    const zoomOut = () => {
        if (zoomLevel > 0.4) setZoomLevel(prev => prev - 0.1);
    };

    return (
        <div className="preview-root min-h-screen flex flex-col items-center bg-gray-100 font-[Times_New_Roman,Times,serif]">

            {/* Inline CSS mapped from HTML for print rules and A4 sizing */}
            <style>{`
                .a4-page {
                    width: 210mm;
                    min-height: 297mm;
                    padding: 15mm 20mm 15mm 20mm;
                    margin: 20px auto;
                    background: #ffffff;
                    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
                    box-sizing: border-box;
                    color: #000000;
                    line-height: 1.35;
                    font-size: 13pt;
                    display: flex;
                    flex-direction: column;
                }
                .dot-input {
                    border: 0;
                    border-bottom: 1px dotted #000000;
                    border-radius: 0;
                    background: transparent;
                    padding: 0 4px;
                    min-width: 0;
                    height: 7mm;
                    font: inherit;
                    color: inherit;
                    outline: none;
                }
                .dot-input:focus { background: #eff6ff; }
                .voucher-table {
                    width: 100%;
                    table-layout: fixed;
                    border-collapse: collapse;
                    font-size: 12pt;
                }
                .voucher-table th, .voucher-table td {
                    border: 1px solid #000000;
                    padding: 4px 5px;
                    height: 9mm;
                    vertical-align: middle;
                    overflow-wrap: anywhere;
                }
                .voucher-table th { font-weight: bold; text-align: center; height: 10mm; }
                .voucher-table .total-row td {
                    height: 12mm;
                    font-weight: bold;
                    background: #f2f2f2;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
                thead { display: table-header-group; }
                tr { break-inside: avoid; page-break-inside: avoid; }
                .signature-footer {
                    margin-top: 24px;
                    min-height: 40mm;
                    break-inside: avoid;
                    page-break-inside: avoid;
                }
                @media print {
                    html, body {
                        margin: 0; padding: 0;
                        background-color: #ffffff;
                    }
                    .no-print { display: none !important; }
                    .screen-wrap {
                        display: block !important;
                        overflow: visible !important;
                        padding: 0 !important;
                    }
                    .preview-root { min-height: 0 !important; display: block !important; }
                    .a4-page {
                        box-shadow: none !important;
                        margin: 0 !important;
                        width: 100% !important;
                        min-height: 0 !important;
                        padding: 0 !important;
                    }
                    .print-zoom-reset { transform: none !important; }
                    @page { size: A4 portrait; margin: 10mm 15mm; }
                }
            `}</style>

            {/* Action Bar Controls */}
            <header className="no-print w-full bg-slate-800 text-white shadow-md sticky top-0 z-50 px-4 py-3">
                <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <i className="fa-solid fa-file-invoice-dollar text-xl text-blue-400"></i>
                        <h1 className="font-sans font-semibold text-lg tracking-wide">Quản Lý PHIẾU XUẤT KHO</h1>
                    </div>

                    <div className="flex items-center flex-wrap gap-2 text-sm font-sans">
                        {/* Zoom Controls */}
                        <div className="flex items-center bg-slate-700 rounded-lg p-1 border border-slate-600">
                            <button onClick={zoomOut} className="px-2 py-1 hover:bg-slate-600 rounded text-slate-200" title="Thu nhỏ">
                                <i className="fa-solid fa-magnifying-glass-minus"></i>
                            </button>
                            <span className="px-2 font-mono text-xs text-blue-300">{Math.round(zoomLevel * 100)}%</span>
                            <button onClick={zoomIn} className="px-2 py-1 hover:bg-slate-600 rounded text-slate-200" title="Phóng to">
                                <i className="fa-solid fa-magnifying-glass-plus"></i>
                            </button>
                        </div>

                        <button onClick={() => window.print()} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 rounded-md transition shadow">
                            <i className="fa-solid fa-print"></i>
                            <span>In phiếu</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Document Container */}
            <div className="screen-wrap w-full flex justify-center overflow-x-auto py-6 px-2">
                <div className="print-zoom-reset" style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top center', transition: 'transform 0.2s' }}>
                    <main className="a4-page">

                        <h2 className="text-center font-bold text-[18pt]">PHIẾU ĐỀ NGHỊ XUẤT KHO</h2>

                        <div className="flex justify-end items-end gap-1 mt-4 text-[12pt]">
                            <span className="mr-1">Ngày:</span>
                            <input aria-label="Ngày" className="dot-input w-[11mm] text-center" />
                            <span>/</span>
                            <input aria-label="Tháng" className="dot-input w-[11mm] text-center" />
                            <span>/ {year}</span>
                        </div>

                        {/* Gõ trực tiếp trên màn hình, hoặc để trống để viết tay sau khi in */}
                        <div className="text-[12pt] mt-4 space-y-3">
                            <div className="flex items-end gap-2">
                                <span className="whitespace-nowrap">Người đề nghị:</span>
                                <input aria-label="Người đề nghị" className="dot-input flex-1 font-bold" />
                                <span className="whitespace-nowrap">Bộ phận:</span>
                                <input aria-label="Bộ phận" className="dot-input w-[45mm]" />
                            </div>
                            <div className="flex items-end gap-2">
                                <span className="whitespace-nowrap">Lý do xuất kho:</span>
                                <input aria-label="Lý do xuất kho" className="dot-input flex-1" />
                            </div>
                            <input aria-label="Lý do xuất kho (dòng 2)" className="dot-input block w-full" />
                        </div>

                        <table className="voucher-table mt-4">
                            <thead>
                                <tr style={{
                                    background: '#f2f2f2'
                                }}>
                                    <th style={{ width: '7%' }}>STT</th>
                                    <th style={{ width: '18%' }}>Mã vật tư</th>
                                    <th style={{ width: '45%' }}>Tên hóa chất</th>
                                    <th style={{ width: '10%' }}>Đơn vị tính</th>
                                    <th style={{ width: '20%' }}>Số lượng</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="text-center italic">Không có dữ liệu để in</td>
                                    </tr>
                                ) : (
                                    <>
                                        {rows.map((row, i) => (
                                            <tr key={row.id}>
                                                <td className="text-center">{i + 1}</td>
                                                <td>{row.code}</td>
                                                <td>{row.name}</td>
                                                <td className="text-center">{row.unit}</td>
                                                <td className="text-right">{formatQty(Number(row.qty))}</td>
                                            </tr>
                                        ))}
                                        <tr className="total-row">
                                            <td colSpan={4} className="text-center">Tổng cộng</td>
                                            <td className="text-right">{formatQty(total, 1)}</td>
                                        </tr>
                                    </>
                                )}
                            </tbody>
                        </table>

                        {/* Chữ ký */}
                        <div className="signature-footer flex justify-around items-start font-bold text-[12pt]">
                            <div>Người đề nghị</div>
                            <div>Trưởng bộ phận</div>
                        </div>

                    </main>
                </div>
            </div>
        </div>
    );
};

export default PreviewPrintFile;