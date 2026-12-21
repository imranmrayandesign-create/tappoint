"use client";

import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays,
  ChartNoAxesCombined, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  ClipboardList, Flower2, LayoutDashboard, Leaf, Menu, MoreHorizontal,
  Package, Plus, Search, Settings2, ShoppingBag, Sparkles, Users, Wallet,
} from "lucide-react";
import { useState } from "react";
import Link from "next/link";

const navGroups = [
  { label: "WORKSPACE", items: [
    { label: "Overview", icon: LayoutDashboard, active: true },
    { label: "Orders", icon: ShoppingBag, count: "8" },
    { label: "Products", icon: Flower2 },
    { label: "Inventory", icon: Package },
    { label: "Customers", icon: Users },
  ]},
  { label: "MANAGEMENT", items: [
    { label: "Finance", icon: Wallet },
    { label: "Analytics", icon: ChartNoAxesCombined },
    { label: "Team", icon: Users },
  ]},
];

const orders = [
  { id: "#BLM-1048", customer: "Анастасия К.", item: "Букет «Пионовый сад»", time: "10:42", amount: "₴ 2 450", status: "В работе", tone: "amber", initials: "АК" },
  { id: "#BLM-1047", customer: "Мария С.", item: "Композиция «Тёплый вечер»", time: "10:18", amount: "₴ 1 890", status: "Готов", tone: "green", initials: "МС" },
  { id: "#BLM-1046", customer: "Екатерина Л.", item: "Букет из 25 роз", time: "09:56", amount: "₴ 3 200", status: "Ожидает", tone: "blue", initials: "ЕЛ" },
  { id: "#BLM-1045", customer: "Дмитрий П.", item: "Авторский букет", time: "09:31", amount: "₴ 1 650", status: "В работе", tone: "amber", initials: "ДП" },
];

const bars = [32, 46, 39, 58, 47, 66, 54, 72, 60, 83, 69, 94, 77, 88, 67, 100, 82, 91, 74, 96, 78, 86, 68, 90, 75, 98, 82, 93];

export default function DashboardView({ storeName, branchName, userName }: { storeName: string; branchName: string; userName: string }) {
  const [activeNav, setActiveNav] = useState("Overview");
  const [period, setPeriod] = useState("7 дней");
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Flower2 size={21} strokeWidth={1.8} /></div>
          <div><div className="brand-name">bloom<span>os</span></div><div className="brand-caption">FLOWER BUSINESS OS</div></div>
          <button className="icon-button sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><ChevronLeft size={18}/></button>
        </div>
        <button className="store-switcher">
          <div className="store-avatar">F</div>
          <div className="store-meta"><strong>{storeName}</strong><span>{branchName}</span></div>
          <ChevronDown size={16} className="muted-icon"/>
        </button>
        <nav className="side-nav">
          {navGroups.map((group) => <div className="nav-group" key={group.label}>
            <div className="nav-label">{group.label}</div>
            {group.items.map(({ label, icon: Icon, count }) => label === "Products" ? <Link key={label} href="/products" className="nav-item">
              <Icon size={18} strokeWidth={1.8}/><span>{label}</span>{count && <span className="nav-count">{count}</span>}
            </Link> : <button key={label} onClick={() => setActiveNav(label)} className={`nav-item ${activeNav === label ? "active" : ""}`}>
              <Icon size={18} strokeWidth={1.8}/><span>{label}</span>{count && <span className="nav-count">{count}</span>}
            </button>)}
          </div>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><Sparkles size={16}/></div><strong>Bloom AI</strong><p>Ваш помощник в управлении цветочным бизнесом.</p><button onClick={() => setActiveNav("Bloom AI")}>Попробовать <ArrowRight size={14}/></button></div>
          <button className="nav-item"><Settings2 size={18}/><span>Настройки</span></button>
          <div className="profile-row"><div className="profile-avatar">IM</div><div className="profile-meta"><strong>{userName}</strong><span>Владелец</span></div><form action="/auth/signout" method="post"><button className="icon-button" aria-label="Выйти" title="Выйти">↗</button></form></div>
        </div>
      </aside>

      {mobileOpen && <button className="mobile-scrim" onClick={() => setMobileOpen(false)} aria-label="Close navigation"/>}
      <section className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20}/></button><div className="breadcrumbs">{storeName} <ChevronRight size={14}/> <span>{activeNav}</span></div></div>
          <div className="topbar-actions"><div className="search-box"><Search size={16}/><span>Поиск</span><kbd>⌘ K</kbd></div><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18}/><i/></button><div className="top-avatar">IM</div></div>
        </header>

        <div className="page-content">\n          <div className="demo-data-note"><span>DEMO MODE</span> Показатели и заказы ниже — демонстрационные примеры. Подключение реальных данных будет следующим этапом.</div>
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> ПОНЕДЕЛЬНИК, 22 ДЕКАБРЯ</div><h1>Доброе утро, {userName} <span>✳</span></h1><p className="page-subtitle">Вот что происходит в вашем цветочном бизнесе сегодня.</p></div><div className="welcome-actions"><button className="secondary-button"><CalendarDays size={16}/> Сегодня <ChevronDown size={14}/></button><button className="primary-button"><Plus size={17}/> Новый заказ</button></div></div>

          <div className="insight-banner"><div className="insight-symbol"><Leaf size={20}/></div><div className="insight-copy"><strong>Сегодня хороший день для роста.</strong><span>Продажи за неделю выросли на 12%. Время проверить остатки популярных цветов.</span></div><button onClick={() => setActiveNav("Analytics")}>Посмотреть аналитику <ArrowRight size={15}/></button><button className="banner-close" aria-label="Dismiss"><span>×</span></button></div>

          <div className="section-heading"><div><h2>Обзор бизнеса</h2><p>Ключевые показатели вашего магазина</p></div><button className="period-select" onClick={() => setPeriod(period === "7 дней" ? "30 дней" : "7 дней")}>{period}<ChevronDown size={15}/></button></div>
          <div className="metrics-grid">
            <Metric title="Выручка" value="₴ 48 290" change="+18.6%" icon={<Wallet size={18}/>} positive note="к прошлому периоду"/>
            <Metric title="Заказы" value="64" change="+12.4%" icon={<ShoppingBag size={18}/>} positive note="к прошлому периоду"/>
            <Metric title="Средний чек" value="₴ 754" change="+5.2%" icon={<Activity size={18}/>} positive note="к прошлому периоду"/>
            <Metric title="Новые клиенты" value="28" change="-2.1%" icon={<Users size={18}/>} note="к прошлому периоду"/>
          </div>

          <div className="dashboard-grid">
            <section className="panel revenue-panel"><div className="panel-header"><div><h3>Динамика выручки</h3><p>Как менялись продажи за выбранный период</p></div><button className="more-button" aria-label="More"><MoreHorizontal size={19}/></button></div><div className="chart-summary"><strong>₴ 48 290</strong><span className="positive-text"><ArrowUpRight size={15}/> 18.6%</span><span className="chart-compare">vs. предыдущие 7 дней</span></div><div className="chart"><div className="chart-y"><span>₴ 5k</span><span>₴ 3k</span><span>₴ 1k</span><span>₴ 0</span></div><div className="chart-main"><div className="chart-gridlines"><i/><i/><i/><i/></div><div className="bars">{bars.map((height, i) => <div className={`bar ${i === 15 ? "bar-highlight" : ""}`} style={{height: `${height}%`}} key={i}><span/></div>)}</div><div className="chart-x"><span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span><span>Пт</span><span>Сб</span><span>Вс</span></div></div></div></section>

            <section className="panel tasks-panel"><div className="panel-header"><div><h3>Требует внимания</h3><p>Несколько важных моментов</p></div><span className="attention-count">3</span></div><div className="task-list"><Task icon={<Package size={17}/>} tone="peach" title="Заканчиваются цветы" detail="Пион Sarah Bernhardt · осталось 4 шт." action="Пополнить"/><Task icon={<ClipboardList size={17}/>} tone="lavender" title="Заказы ожидают сборки" detail="3 заказа требуют внимания" action="Открыть"/><Task icon={<Users size={17}/>} tone="sage" title="Новые отзывы" detail="2 отзыва ждут вашего ответа" action="Ответить"/></div><button className="text-link">Все уведомления <ArrowRight size={15}/></button></section>
          </div>

          <section className="panel orders-panel"><div className="panel-header orders-heading"><div><h3>Последние заказы</h3><p>Следите за текущими заказами магазина</p></div><button className="view-all" onClick={() => setActiveNav("Orders")}>Все заказы <ArrowRight size={15}/></button></div><div className="table-wrap"><table><thead><tr><th>ЗАКАЗ</th><th>КЛИЕНТ</th><th>ТОВАР</th><th>ВРЕМЯ</th><th>СУММА</th><th>СТАТУС</th><th/></tr></thead><tbody>{orders.map(order => <tr key={order.id}><td className="order-id">{order.id}</td><td><div className="customer-cell"><span className="customer-avatar">{order.initials}</span>{order.customer}</div></td><td className="product-cell">{order.item}</td><td className="time-cell">{order.time}</td><td className="amount-cell">{order.amount}</td><td><span className={`status status-${order.tone}`}><i/>{order.status}</span></td><td><button className="row-more" aria-label="Order options"><MoreHorizontal size={18}/></button></td></tr>)}</tbody></table></div></section>
          <footer className="page-footer"><span>BloomOS <span className="footer-dot">·</span> Рабочее пространство цветочного бизнеса</span><span>Сделано с <span className="heart">♥</span> для флористов</span></footer>
        </div>
      </section>
    </main>
  );
}

function Metric({title, value, change, icon, positive, note}: {title:string; value:string; change:string; icon:React.ReactNode; positive?:boolean; note:string}) {
  return <div className="metric-card"><div className="metric-top"><span>{title}</span><span className="metric-icon">{icon}</span></div><div className="metric-value">{value}</div><div className="metric-bottom"><span className={positive ? "positive-text" : "negative-text"}>{positive ? <ArrowUpRight size={14}/> : <ArrowDownRight size={14}/>} {change}</span><span>{note}</span></div></div>;
}
function Task({icon, tone, title, detail, action}: {icon:React.ReactNode; tone:string; title:string; detail:string; action:string}) {
  return <div className="task-item"><div className={`task-icon task-${tone}`}>{icon}</div><div className="task-copy"><strong>{title}</strong><span>{detail}</span></div><button>{action}</button></div>;
}
