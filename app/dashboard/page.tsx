'use client'

import { useEffect, useState } from 'react'
import { Sidebar } from '@/components/sidebar'
import { Card } from '@/components/ui/card'
import { Briefcase, CalendarDays, LogOut, Mail, Phone, User, AtSign } from 'lucide-react'

const GALLERY = [
  { src: '/images/dien-mat-troi.jpg', title: 'Năng lượng xanh', desc: 'Điện mặt trời phục vụ vận hành nhà máy' },
  { src: '/images/xe-hut-bun.jpg', title: 'Đội xe vận hành', desc: 'Luôn sẵn sàng phục vụ khách hàng' },
]

// Lời chào theo giờ trong ngày
function getGreeting() {
  const h = new Date().getHours()
  if (h < 11) return 'Chào buổi sáng'
  if (h < 14) return 'Chào buổi trưa'
  if (h < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

// Lấy chữ cái đầu của 2 từ cuối trong tên (VD: "Nguyễn Văn An" → "VA")
function getInitials(name: string) {
  const words = (name || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ''
  const picked = words.length === 1 ? [words[0]] : words.slice(-2)
  return picked.map((w) => w[0]).join('').toUpperCase()
}

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null)
  const [today, setToday] = useState('')
  const [greeting, setGreeting] = useState('Xin chào')

  useEffect(() => {
    const userData = localStorage.getItem('user')
    if (!userData) {
      window.location.href = '/'
      return
    }
    try {
      setUser(JSON.parse(userData))
    } catch {
      // Dữ liệu đăng nhập bị hỏng → đăng nhập lại
      localStorage.removeItem('user')
      window.location.href = '/'
      return
    }

    setGreeting(getGreeting())
    setToday(
      new Date().toLocaleDateString('vi-VN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    )
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('user')
    window.location.href = '/'
  }

  // Trạng thái đang tải: khung xương thay vì chữ "Loading..."
  if (!user) {
    return (
      <div className="flex">
        <Sidebar />
        <div className="flex-1 md:ml-64">
          <div className="p-4 md:p-6 bg-gray-50 min-h-screen animate-pulse" aria-busy="true" aria-label="Đang tải thông tin">
            <div className="h-8 w-64 bg-gray-200 rounded-lg mb-6" />
            <div className="h-72 bg-gray-200 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  const displayName: string = user.name || 'bạn'
  const firstName = displayName.trim().split(/\s+/).slice(-1)[0]

  // Các thông tin bổ sung: chỉ hiển thị dòng nào thực sự có dữ liệu
  const details = [
    { icon: Briefcase, label: 'Chức vụ', value: user.chucVu },
    { icon: AtSign, label: 'Tên đăng nhập', value: user.username },
    { icon: Phone, label: 'Số điện thoại', value: user.phone ?? user.soDienThoai },
    { icon: Mail, label: 'Email', value: user.email },
  ].filter((d) => d.value)

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 md:ml-64">
        {/*
          Desktop (md+): cao đúng bằng màn hình, không cuộn (md:h-screen).
          Mobile: nội dung xếp dọc và cuộn bình thường vì màn hình quá hẹp.
        */}
        <div className="p-4 md:p-6 bg-gray-50 min-h-screen md:h-screen md:overflow-hidden flex flex-col gap-4">
          {/* Lời chào + ngày hôm nay */}
          <div className="shrink-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
                {greeting}, {displayName}!
              </h1>
              <p className="text-gray-500 text-sm md:text-base">Đây là thông tin nhân viên của bạn.</p>
            </div>
            {today && (
              <div className="flex items-center gap-2 text-sm text-gray-600 bg-white border border-gray-200 rounded-full px-4 py-2 w-fit">
                <CalendarDays className="w-4 h-4 text-sky-600" aria-hidden />
                <span className="capitalize">{today}</span>
              </div>
            )}
          </div>

          {/* Nội dung chính: hồ sơ (trái) + ảnh (phải) */}
          <div className="flex-1 min-h-0 grid gap-4 md:grid-cols-5">
            {/* ---------- THẺ HỒ SƠ ---------- */}
            <Card className="md:col-span-3 flex flex-col overflow-hidden min-h-0">
              {/* Ảnh bìa: co giãn để lấp phần cao còn lại */}
              <div className="relative flex-1 min-h-[130px] bg-sky-700">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/nha-may.jpg"
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-sky-900/60 via-sky-800/20 to-transparent" />
                <div className="absolute -bottom-10 left-6">
                  <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center shadow-md border-4 border-white">
                    {getInitials(displayName) ? (
                      <span className="text-2xl font-bold text-sky-600" aria-hidden>
                        {getInitials(displayName)}
                      </span>
                    ) : (
                      <User className="w-10 h-10 text-sky-600" aria-hidden />
                    )}
                  </div>
                </div>
              </div>

              {/* Tên + chi tiết */}
              <div className="shrink-0 pt-14 pb-5 px-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-2xl font-bold text-gray-800 truncate">{displayName}</h2>
                    {user.chucVu && <p className="text-sky-600 font-medium">{user.chucVu}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="shrink-0 inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-red-600 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                  >
                    <LogOut className="w-4 h-4" aria-hidden />
                    Đăng xuất
                  </button>
                </div>

                {details.length > 0 && (
                  <dl className="grid gap-3 sm:grid-cols-2 mt-4">
                    {details.map(({ icon: Icon, label, value }) => (
                      <div key={label} className="flex items-center gap-3 rounded-xl bg-gray-50 px-3 py-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-600">
                          <Icon className="w-4 h-4" aria-hidden />
                        </span>
                        <div className="min-w-0">
                          <dt className="text-xs text-gray-500">{label}</dt>
                          <dd className="text-sm font-medium text-gray-800 truncate">{String(value)}</dd>
                        </div>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </Card>

            {/* ---------- ẢNH CÔNG TY (2 ảnh xếp dọc, chia đều chiều cao) ---------- */}
            <div className="md:col-span-2 grid gap-4 md:grid-rows-2 min-h-0">
              {GALLERY.map((g) => (
                <figure
                  key={g.src}
                  className="relative overflow-hidden rounded-xl bg-sky-100 shadow-sm min-h-[180px] md:min-h-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.src} alt={g.title} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-4 pt-10 bg-gradient-to-t from-slate-900/75 to-transparent">
                    <p className="text-white font-semibold">{g.title}</p>
                    <p className="text-white/80 text-sm">{g.desc}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}