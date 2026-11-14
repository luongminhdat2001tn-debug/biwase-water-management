// ==========================================
// TRANG ĐĂNG NHẬP - Login Page (phiên bản 3D)
// ==========================================
// Bố cục:
// - Nền: 3 ảnh thực tế toàn màn hình, chuyển mượt + dịch nhẹ theo chuột
// - Trái: thẻ đăng nhập kính mờ, nghiêng nhẹ theo con trỏ chuột
// - Phải: tên công ty + slogan + chọn ảnh nền
// - Widget ngày giờ + thời tiết Long An
//
// ẢNH: đặt 3 file vào public/images/ (cùng cấp với thư mục src/app)
//   xe-hut-bun.jpg, dien-mat-troi.jpg, nha-may.jpg
//   Kiểm tra: mở http://localhost:3000/images/nha-may.jpg phải thấy ảnh
//
// ĐĂNG NHẬP: giữ nguyên getAccountByCredentials (Supabase)
// ==========================================

'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import { getAccountByCredentials } from '@/lib/db'

// ------------------------------------------
// DỮ LIỆU 3 ẢNH TRONG VÒNG QUAY 3D
// ------------------------------------------
const SLIDES = [
  {
    src: '/images/nha-may.jpg',
    title: 'Nhà máy xử lý nước',
    desc: 'Hệ thống bể chứa và xử lý hiện đại',
  },
  {
    src: '/images/dien-mat-troi.jpg',
    title: 'Năng lượng xanh',
    desc: 'Điện mặt trời phục vụ vận hành nhà máy',
  },
  {
    src: '/images/xe-hut-bun.jpg',
    title: 'Đội xe vận hành',
    desc: 'Luôn sẵn sàng phục vụ khách hàng',
  },
]
const STEP = 360 / SLIDES.length // 120 độ mỗi ảnh

// ------------------------------------------
// COMPONENT: Widget Thời Tiết
// Hiển thị ngày tháng năm + thời tiết tại Long An
// Gọi API Open-Meteo (miễn phí, không cần key)
// ------------------------------------------
function WeatherWidget() {
  const [weather, setWeather] = useState<any>(null)
  const [currentDate, setCurrentDate] = useState('')
  const [currentTime, setCurrentTime] = useState('')

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date()
      setCurrentDate(
        now.toLocaleDateString('vi-VN', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      )
      setCurrentTime(
        now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      )
    }
    updateDateTime()
    const timer = setInterval(updateDateTime, 60000)

    fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=10.536&longitude=106.413&current=temperature_2m,weather_code,relative_humidity_2m&timezone=Asia%2FHo_Chi_Minh'
    )
      .then((res) => res.json())
      .then((data) => {
        if (data.current) setWeather(data.current)
      })
      .catch(() => { })

    return () => clearInterval(timer)
  }, [])

  const getWeatherInfo = (code: number) => {
    if (code <= 1) return { text: 'Trời quang', icon: '☀️' }
    if (code <= 3) return { text: 'Có mây', icon: '⛅' }
    if (code <= 48) return { text: 'Sương mù', icon: '🌫️' }
    if (code <= 57) return { text: 'Mưa phùn', icon: '🌧️' }
    if (code <= 67) return { text: 'Mưa', icon: '🌧️' }
    if (code <= 77) return { text: 'Mưa tuyết', icon: '🌨️' }
    if (code <= 82) return { text: 'Mưa rào', icon: '🌦️' }
    return { text: 'Giông bão', icon: '⛈️' }
  }

  return (
    <div className="relative md:absolute md:top-5 md:left-5 z-20 mx-auto md:mx-0 mt-4 md:mt-0 w-fit max-w-[280px] bg-white/80 backdrop-blur-md rounded-2xl px-4 py-3 shadow-lg border border-white/60">
      <p className="text-sm font-medium text-slate-700 capitalize">{currentDate}</p>
      <p className="text-xs text-slate-500">{currentTime}</p>

      {weather && (
        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-200">
          <span className="text-2xl" aria-hidden>
            {getWeatherInfo(weather.weather_code).icon}
          </span>
          <div>
            <p className="text-lg font-bold text-slate-800 leading-tight">
              {Math.round(weather.temperature_2m)}°C
            </p>
            <p className="text-xs text-slate-500">
              {getWeatherInfo(weather.weather_code).text} • Độ ẩm {weather.relative_humidity_2m}%
            </p>
          </div>
        </div>
      )}
      <p className="text-xs text-slate-400 mt-1">🔴 MST: 1101806214</p>
      <p className="text-xs text-slate-400 mt-1">📍 Thửa đất số 771, tờ bản đồ số 60, Quốc lộ 1A, ấp Nhị Thành 1, xã Thủ Thừa, tỉnh Tây Ninh</p>
    </div>
  )
}

// ------------------------------------------
// COMPONENT: Ảnh nền toàn màn hình
// 3 ảnh chuyển mượt (crossfade) + zoom chậm.
// Ảnh rõ nét, chỉ phủ một lớp xanh nhẹ để chữ dễ đọc.
// ------------------------------------------
function BackgroundSlideshow({ active }: { active: number }) {
  return (
    <div className="absolute inset-0" aria-hidden>
      {SLIDES.map((s, i) => (
        <div
          key={s.src}
          className={`bg-slide absolute inset-0 transition-opacity duration-[1400ms] ease-in-out ${i === active ? 'opacity-100' : 'opacity-0'
            }`}
        >
          {/* Dùng thẻ <img> thường (không qua next/image) để tránh lỗi tối ưu ảnh / cấu hình */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={s.src}
            alt=""
            loading={i === 0 ? 'eager' : 'lazy'}
            draggable={false}
            className={`absolute inset-0 w-full h-full object-cover ${i === active ? 'bg-zoom' : ''}`}
          />
        </div>
      ))}
      {/* Lớp phủ: tối ở bên trái (chỗ form) và phía dưới, để ảnh vẫn nhìn rõ bên phải */}
      <div className="absolute inset-0 bg-gradient-to-r from-sky-950/75 via-sky-900/35 to-sky-900/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-sky-950/60 via-transparent to-transparent" />
    </div>
  )
}

// ------------------------------------------
// COMPONENT CHÍNH: Trang Đăng Nhập
// ------------------------------------------
export default function LoginPage() {
  const [signInUsername, setSignInUsername] = useState('')
  const [signInPassword, setSignInPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [capsOn, setCapsOn] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [error, setError] = useState('')
  const [shakeKey, setShakeKey] = useState(0)
  const [loading, setLoading] = useState(false)
  const [greeting, setGreeting] = useState('Xin chào')
  const [bgIndex, setBgIndex] = useState(0)

  // Tự động đổi ảnh nền mỗi 7 giây (tắt nếu người dùng bật giảm chuyển động)
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const t = setInterval(() => setBgIndex((i) => (i + 1) % SLIDES.length), 7000)
    return () => clearInterval(t)
  }, [])

  const rootRef = useRef<HTMLDivElement>(null)

  // Lời chào theo giờ trong ngày + nhớ tên đăng nhập
  useEffect(() => {
    const h = new Date().getHours()
    setGreeting(h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối')
    try {
      const saved = localStorage.getItem('rememberedUsername')
      if (saved) {
        setSignInUsername(saved)
        setRemember(true)
      }
    } catch { }
  }, [])

  // Hiệu ứng 3D: cập nhật biến CSS --mx / --my theo vị trí chuột
  // (không dùng state để tránh render lại liên tục)
  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return
    const el = rootRef.current
    if (!el) return
    const x = (e.clientX / window.innerWidth) * 2 - 1
    const y = (e.clientY / window.innerHeight) * 2 - 1
    el.style.setProperty('--mx', x.toFixed(3))
    el.style.setProperty('--my', y.toFixed(3))
  }, [])

  // ------------------------------------------
  // XỬ LÝ ĐĂNG NHẬP
  // 1. Gọi Supabase tìm tài khoản theo username + password
  // 2. Nếu đúng → lưu session vào localStorage → chuyển trang
  // 3. Nếu sai → hiển thị lỗi (và rung nhẹ thẻ đăng nhập)
  // ------------------------------------------
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!signInUsername.trim() || !signInPassword) {
      setError('Vui lòng nhập tên đăng nhập và mật khẩu.')
      setShakeKey((k) => k + 1)
      return
    }

    setLoading(true)
    try {
      const account = await getAccountByCredentials(signInUsername, signInPassword)

      if (account) {
        try {
          if (remember) localStorage.setItem('rememberedUsername', signInUsername)
          else localStorage.removeItem('rememberedUsername')
        } catch { }
        localStorage.setItem('user', JSON.stringify(account))
        window.location.href = '/dashboard'
        return // giữ trạng thái loading trong lúc chuyển trang
      } else {
        setError('Tên đăng nhập hoặc mật khẩu chưa đúng. Vui lòng kiểm tra và thử lại.')
        setShakeKey((k) => k + 1)
      }
    } catch {
      setError('Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.')
      setShakeKey((k) => k + 1)
    }
    setLoading(false)
  }

  const inputClass =
    'peer w-full rounded-xl bg-white/70 border border-slate-200 py-3.5 pl-12 pr-4 text-base text-slate-800 placeholder-transparent outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/20'
  const labelClass =
    'pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 text-slate-500 transition-all duration-200 ' +
    'peer-focus:top-2.5 peer-focus:text-xs peer-focus:text-sky-700 ' +
    'peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:text-xs'

  return (
    <div
      ref={rootRef}
      onPointerMove={handlePointerMove}
      className="login-root relative min-h-screen w-full overflow-hidden bg-sky-950"
    >
      {/* ====================================== */}
      {/* NỀN: ảnh toàn màn hình, dịch nhẹ theo chuột */}
      {/* ====================================== */}
      <div className="absolute -inset-6 login-bg" aria-hidden>
        <BackgroundSlideshow active={bgIndex} />
      </div>

      {/* Hiệu ứng sóng nước phía dưới (3 lớp) */}
      <div className="absolute inset-x-0 bottom-0 h-[14%] min-h-[70px] max-h-[140px] overflow-hidden pointer-events-none z-[1]" aria-hidden>
        <svg className="absolute bottom-0 -left-[25%] w-[150%] h-[100%] wave wave-1" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path fill="#1e40af" fillOpacity="0.55" d="M0,32L40,58.7C80,85,160,139,240,154.7C320,171,400,149,480,122.7C560,96,640,64,720,74.7C800,85,880,139,960,154.7C1040,171,1120,149,1200,128C1280,107,1360,85,1400,74.7L1440,64L1440,320L0,320Z" />
        </svg>
        <svg className="absolute bottom-0 -left-[25%] w-[150%] h-[75%] wave wave-2" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path fill="#2563eb" fillOpacity="0.5" d="M0,64L40,96C80,128,160,192,240,197.3C320,203,400,149,480,128C560,107,640,117,720,138.7C800,160,880,192,960,186.7C1040,181,1120,139,1200,122.7C1280,107,1360,117,1400,122.7L1440,128L1440,320L0,320Z" />
        </svg>
        <svg className="absolute bottom-0 -left-[25%] w-[150%] h-[50%] wave wave-3" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path fill="#60a5fa" fillOpacity="0.45" d="M0,128L40,149.3C80,171,160,213,240,218.7C320,224,400,192,480,176C560,160,640,160,720,176C800,192,880,224,960,224C1040,224,1120,192,1200,170.7C1280,149,1360,139,1400,133.3L1440,128L1440,320L0,320Z" />
        </svg>
      </div>

      <WeatherWidget />

      {/* ====================================== */}
      {/* NỘI DUNG CHÍNH                         */}
      {/* Desktop: trái = form, phải = ảnh 3D    */}
      {/* Mobile: ảnh 3D trên, form dưới         */}
      {/* ====================================== */}
      <main className="relative z-10 min-h-screen grid md:grid-cols-2 items-center gap-6 md:gap-4 px-4 py-6 md:px-10 lg:px-16">
        {/* ---------- BÊN PHẢI (mobile: lên trên) ---------- */}
        <section className="md:order-2 flex flex-col items-center md:items-start text-center md:text-left text-white md:pl-8 pt-2">
          <div className="hero-text">
            <h2 className="text-2xl md:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
              Công Ty Cổ Phần Nước
              <br className="hidden md:block" /> BIWASE LONG AN
            </h2>
            <p className="mt-3 text-base md:text-xl font-light italic text-sky-50/95">
              Chất lượng tạo nên niềm tin
            </p>
          </div>

          {/* Chuyển ảnh nền + chú thích ảnh hiện tại */}
          <div className="hidden md:block mt-10">
            <p className="text-sm text-white/90 hero-text">
              {SLIDES[bgIndex].title} · {SLIDES[bgIndex].desc}
            </p>
            <div className="flex items-center gap-3 mt-3" role="tablist" aria-label="Chọn ảnh nền">
              {SLIDES.map((s, i) => (
                <button
                  key={s.src}
                  type="button"
                  role="tab"
                  aria-selected={i === bgIndex}
                  aria-label={s.title}
                  onClick={() => setBgIndex(i)}
                  className={`h-2.5 rounded-full transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${i === bgIndex ? 'w-8 bg-white' : 'w-2.5 bg-white/50 hover:bg-white/80'
                    }`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ---------- BÊN TRÁI: FORM ---------- */}
        <section className="md:order-1 flex items-center justify-center">
          <div className="login-card-tilt w-full max-w-[420px]">
            <form
              key={shakeKey}
              onSubmit={handleSignIn}
              noValidate
              className={`login-card relative w-full rounded-3xl bg-white/85 backdrop-blur-xl border border-white/70 p-7 md:p-9 flex flex-col items-center ${shakeKey > 0 && error ? 'shake' : ''
                }`}
            >
              {/* Logo nổi 3D */}
              <div className="logo-float -mt-16 md:-mt-20 mb-3">
                <Image
                  src="/logo.png"
                  alt="Công Ty Cổ Phần Nước BIWASE Long An"
                  width={140}
                  height={140}
                  className="object-contain w-[96px] h-[96px] md:w-[120px] md:h-[120px] drop-shadow-[0_14px_14px_rgba(3,40,90,0.35)]"
                  priority
                />
              </div>

              <h1 className="text-2xl md:text-[28px] font-bold text-slate-800 text-center">
                {greeting}!
              </h1>
              <p className="text-sm text-slate-500 mt-1 mb-6 text-center">
                Đăng nhập để vào hệ thống quản lý
              </p>

              {/* Thông báo lỗi: nói rõ chuyện gì xảy ra + cách sửa */}
              {error && (
                <div
                  role="alert"
                  className="w-full flex gap-2 items-start bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm mb-4"
                >
                  <svg className="w-5 h-5 shrink-0 mt-px" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              {/* Tên đăng nhập */}
              <div className="relative w-full mb-4">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                </span>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  placeholder="Tên đăng nhập"
                  value={signInUsername}
                  onChange={(e) => setSignInUsername(e.target.value)}
                  className={inputClass}
                />
                <label htmlFor="username" className={labelClass}>Tên đăng nhập</label>
              </div>

              {/* Mật khẩu (có nút hiện/ẩn + cảnh báo Caps Lock) */}
              <div className="relative w-full mb-1">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                </span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Mật khẩu"
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  onKeyUp={(e) => setCapsOn(e.getModifierState('CapsLock'))}
                  onKeyDown={(e) => setCapsOn(e.getModifierState('CapsLock'))}
                  className={inputClass + ' pr-12'}
                />
                <label htmlFor="password" className={labelClass}>Mật khẩu</label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                  )}
                </button>
              </div>
              <p
                className={`w-full text-xs text-amber-600 mb-2 h-4 transition-opacity ${capsOn ? 'opacity-100' : 'opacity-0'}`}
                aria-live="polite"
              >
                {capsOn ? 'Caps Lock đang bật' : ''}
              </p>

              {/* Nhớ tên đăng nhập + Quên mật khẩu */}
              <div className="flex items-center justify-between w-full mb-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="w-4 h-4 accent-[#0284c7] cursor-pointer"
                  />
                  <span className="text-sm text-slate-700">Nhớ tên đăng nhập</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowHelp(!showHelp)}
                  aria-expanded={showHelp}
                  className="text-sm font-semibold text-[#0284c7] hover:text-[#0369a1] hover:underline transition-colors"
                >
                  Quên mật khẩu?
                </button>
              </div>
              {showHelp && (
                <p className="w-full text-sm text-slate-600 bg-sky-50 border border-sky-100 rounded-xl px-4 py-3 mt-3">
                  Vui lòng liên hệ quản trị viên hệ thống để được cấp lại mật khẩu.
                </p>
              )}

              {/* Nút đăng nhập: hiệu ứng nút nổi 3D, ấn xuống khi bấm */}
              <button
                type="submit"
                disabled={loading}
                className="btn-3d mt-6 w-full flex items-center justify-center gap-2 rounded-xl bg-[#0284c7] text-white py-3.5 font-semibold text-base cursor-pointer disabled:cursor-wait focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                {loading ? (
                  <>
                    <span className="spinner" aria-hidden />
                    Đang đăng nhập...
                  </>
                ) : (
                  'Đăng nhập'
                )}
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* ====================================== */}
      {/* CSS: 3D, sóng nước, rung khi lỗi       */}
      {/* ====================================== */}
      <style jsx global>{`
        .login-root {
          --mx: 0;
          --my: 0;
          perspective: 1400px;
        }

        /* Nền dịch chuyển rất nhẹ ngược hướng chuột (chiều sâu) */
        .login-bg {
          transform: translate3d(calc(var(--mx) * -16px), calc(var(--my) * -12px), 0);
          transition: transform 0.25s ease-out;
        }

        /* ---------- Thẻ đăng nhập nghiêng theo chuột ---------- */
        .login-card-tilt {
          transform-style: preserve-3d;
          transform: rotateY(calc(var(--mx) * 5deg)) rotateX(calc(var(--my) * -4deg));
          transition: transform 0.2s ease-out;
          margin-top: 4.5rem;
        }
        .login-card {
          box-shadow:
            0 2px 0 rgba(255, 255, 255, 0.8) inset,
            0 30px 60px -20px rgba(2, 30, 70, 0.55),
            0 12px 24px -12px rgba(2, 30, 70, 0.35);
        }
        .logo-float {
          transform: translateZ(60px);
          animation: floaty 5s ease-in-out infinite;
        }

        /* ---------- Ảnh nền ---------- */
        .bg-zoom {
          animation: slowZoom 9s ease-out forwards;
        }
        .hero-text {
          text-shadow: 0 2px 16px rgba(2, 20, 50, 0.55);
        }

        /* ---------- Nút 3D ---------- */
        .btn-3d {
          box-shadow: 0 5px 0 #075985, 0 14px 20px -6px rgba(3, 105, 161, 0.5);
          transition: transform 0.12s ease, box-shadow 0.12s ease, background-color 0.2s;
        }
        .btn-3d:hover:not(:disabled) {
          background-color: #0391dd;
          transform: translateY(-1px);
          box-shadow: 0 6px 0 #075985, 0 18px 24px -6px rgba(3, 105, 161, 0.5);
        }
        .btn-3d:active:not(:disabled) {
          transform: translateY(4px);
          box-shadow: 0 1px 0 #075985, 0 6px 10px -4px rgba(3, 105, 161, 0.5);
        }
        .btn-3d:disabled {
          opacity: 0.85;
        }
        .spinner {
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          border: 2px solid rgba(255, 255, 255, 0.4);
          border-top-color: #fff;
          animation: spin 0.8s linear infinite;
        }

        /* ---------- Sóng nước ---------- */
        .wave {
          animation: waveFlow linear infinite alternate;
        }
        .wave-1 { animation-duration: 6s; }
        .wave-2 { animation-duration: 5s; animation-delay: 0.5s; }
        .wave-3 { animation-duration: 4s; animation-delay: 0.2s; }

        /* ---------- Rung khi đăng nhập sai ---------- */
        .shake {
          animation: shake 0.45s ease;
        }

        @keyframes waveFlow {
          0% { transform: translateX(-15%); }
          100% { transform: translateX(15%); }
        }
        @keyframes slowZoom {
          from { transform: scale(1); }
          to { transform: scale(1.08); }
        }
        @keyframes floaty {
          0%, 100% { transform: translateZ(60px) translateY(0); }
          50% { transform: translateZ(60px) translateY(-6px); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(7px); }
          60% { transform: translateX(-5px); }
          80% { transform: translateX(3px); }
        }

        /* Tôn trọng người dùng bật "giảm chuyển động" */
        @media (prefers-reduced-motion: reduce) {
          .wave, .logo-float, .shake, .spinner, .bg-zoom { animation: none; }
          .login-card-tilt, .login-bg { transition: none; }
        }

        /* Mobile: bỏ nghiêng theo chuột, thu gọn khoảng cách */
        @media (max-width: 767px) {
          .login-card-tilt { transform: none; margin-top: 4rem; }
        }
      `}</style>
    </div>
  )
}