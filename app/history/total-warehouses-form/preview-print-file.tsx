import React, { useState } from 'react';

// Cấu trúc 1 dòng trong phiếu xuất kho (dùng chung cho trang history + trang in)
export interface RowData {
    id: string | number;
    wh: string;
    code: string;
    name: string;
    unit: string;
    qty: number;
    note: string;
}

// Gộp các dòng liền nhau có cùng ghi chú (giống ô merge trong file Excel)
const groupByNote = (rows: RowData[]) =>
    rows.reduce<RowData[][]>((groups, row) => {
        const last = groups[groups.length - 1];
        const note = (row.note ?? '').trim();
        if (last && note && (last[0].note ?? '').trim() === note) last.push(row);
        else groups.push([row]);
        return groups;
    }, []);

const PreviewPrintFile: React.FC<{ rows: RowData[] }> = ({ rows }) => {
    const [zoomLevel, setZoomLevel] = useState<number>(1);
    const year = new Date().getFullYear();
    const groups = groupByNote(rows);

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
                .voucher-table {
                    width: 100%;
                    table-layout: fixed;
                    border-collapse: collapse;
                    margin-top: 8px;
                    font-size: 12pt;
                }
                .voucher-table th, .voucher-table td {
                    border: 1px solid #000000;
                    padding: 6px 5px;
                    text-align: center;
                    vertical-align: middle;
                    overflow-wrap: anywhere;
                }
                .voucher-table th { font-weight: bold; height: 14mm; }
                .voucher-table td { height: 13mm; }
                .voucher-table td.note { text-align: left; }
                thead { display: table-header-group; }
                tr, tbody { break-inside: avoid; page-break-inside: avoid; }
                .signature-footer {
                    margin-top: 16px;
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

                        {/* Đầu phiếu: logo, tên công ty, quốc hiệu */}
                        <div className="flex items-start gap-2">
                            <img src='/logo.png' alt="Logo công ty" className="w-[24mm] h-[26mm] object-contain shrink-0" />
                            <div className="flex-1 pt-2 text-center font-bold text-[11.5pt]">
                                <div>CÔNG TY CỔ PHẦN NƯỚC</div>
                                <div><span className="underline underline-offset-4">BIWASE – LONG AN</span></div>
                            </div>
                            <div className="pt-2 text-center font-bold text-[11.5pt] whitespace-nowrap">
                                <div>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                                <div><span className="underline underline-offset-4">Độc lập - Tự do - Hạnh phúc</span></div>
                            </div>
                        </div>

                        <div className="text-right italic mt-4 pr-6">
                            Thủ Thừa, ngày ......... tháng ......... năm {year}
                        </div>

                        <h2 className="text-center font-bold text-[14pt] mt-4 mb-5">PHIẾU ĐỀ NGHỊ XUẤT KHO</h2>

                        {/* Thông tin người đề nghị: để trống cho viết tay */}
                        <div className="text-[12pt] space-y-3">
                            {[['Họ và tên:', 'Đơn vị:'], ['Lý do sử dụng:']].map((line) => (
                                <div key={line[0]} className="flex gap-4">
                                    {line.map((label) => (
                                        <div key={label} className="flex flex-1 items-end gap-1">
                                            <span className="whitespace-nowrap">{label}</span>
                                            <span className="flex-1 border-b border-dotted border-black"></span>
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>

                        <table className="voucher-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '7%' }}>STT</th>
                                    <th style={{ width: '20%' }}>Tên vật tư</th>
                                    <th style={{ width: '6%' }}>Đvt</th>
                                    <th style={{ width: '20%' }}>Mã VT</th>
                                    <th style={{ width: '18%' }}>SỐ LƯỢNG</th>
                                    <th style={{ width: '29%' }}>Ghi chú</th>
                                </tr>
                            </thead>
                            {rows.length === 0 && (
                                <tbody>
                                    <tr>
                                        <td colSpan={6} className="italic">Không có dữ liệu để in</td>
                                    </tr>
                                </tbody>
                            )}
                            {/* Mỗi nhóm ghi chú là 1 tbody để không bị cắt giữa 2 trang */}
                            {groups.map((group, g) => {
                                const start = groups.slice(0, g).reduce((n, x) => n + x.length, 0);
                                return (
                                    <tbody key={group[0].id}>
                                        {group.map((row, i) => (
                                            <tr key={row.id}>
                                                <td>{start + i + 1}</td>
                                                <td>{row.name}</td>
                                                <td>{row.unit}</td>
                                                <td>{row.code}</td>
                                                <td>{Number(row.qty).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}</td>
                                                {/* {i === 0 && (
                                                    <td className="note" rowSpan={group.length}>{row.note}</td>
                                                )} */}
                                                <td className="note" rowSpan={1}>{row.note}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                );
                            })}
                        </table>

                        {/* Chữ ký */}
                        <div className="signature-footer flex justify-between font-bold text-[12pt]">
                            <div className="text-center w-[40%] self-start">Trưởng bộ phận</div>
                            <div className="text-center w-[40%] self-start">Người đề nghị</div>
                        </div>

                    </main>
                </div>
            </div>
        </div>
    );
};

export default PreviewPrintFile;