import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Receipt,
  Shield,
  HeartPulse,
  CreditCard,
  Calendar,
  Bell,
  BellRing,
  Plus,
  Search,
  Filter,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  TrendingUp,
  DollarSign,
  X,
  Edit3,
  Trash2,
  Eye,
  LayoutDashboard,
  List,
  CalendarDays,
  Settings,
  Moon,
  Sun,
  Menu,
  ArrowUpRight,
  ArrowDownRight,
  MoreVertical,
  CircleDot,
} from 'lucide-react';
import { format, isToday, isTomorrow, isPast, isFuture, addDays, differenceInDays, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { Deadline, Category, Priority, Status } from './types';
import { categories, sampleDeadlines } from './data';

const categoryIcons: Record<string, any> = {
  Receipt,
  Shield,
  HeartPulse,
  CreditCard,
};

function getCategoryInfo(categoryId: Category) {
  return categories.find(c => c.id === categoryId)!;
}

function getPriorityColor(priority: Priority) {
  switch (priority) {
    case 'alta': return 'text-red-500 bg-red-500/10 border-red-500/30';
    case 'media': return 'text-amber-500 bg-amber-500/10 border-amber-500/30';
    case 'baja': return 'text-green-500 bg-green-500/10 border-green-500/30';
  }
}

function getStatusColor(status: Status) {
  switch (status) {
    case 'pendiente': return 'text-blue-500 bg-blue-500/10';
    case 'pagado': return 'text-green-500 bg-green-500/10';
    case 'vencido': return 'text-red-500 bg-red-500/10';
    case 'cancelado': return 'text-gray-500 bg-gray-500/10';
  }
}

function getStatusLabel(status: Status) {
  switch (status) {
    case 'pendiente': return 'Pendiente';
    case 'pagado': return 'Pagado';
    case 'vencido': return 'Vencido';
    case 'cancelado': return 'Cancelado';
  }
}

function getDaysUntil(dateStr: string): number {
  const date = parseISO(dateStr);
  return differenceInDays(date, new Date());
}

function getDueDateLabel(dateStr: string): string {
  const date = parseISO(dateStr);
  const days = getDaysUntil(dateStr);
  if (isToday(date)) return 'Hoy';
  if (isTomorrow(date)) return 'Mañana';
  if (days < 0) return `Vencido hace ${Math.abs(days)} días`;
  if (days <= 7) return `En ${days} días`;
  return format(date, "d 'de' MMMM", { locale: es });
}

export default function App() {
  const [deadlines, setDeadlines] = useState<Deadline[]>(sampleDeadlines);
  const [activeView, setActiveView] = useState<'dashboard' | 'list' | 'calendar'>('dashboard');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState<Deadline | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [notification, setNotification] = useState<string | null>(null);

  const filteredDeadlines = useMemo(() => {
    let filtered = deadlines;
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(d => d.category === selectedCategory);
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(d =>
        d.title.toLowerCase().includes(query) ||
        d.description.toLowerCase().includes(query) ||
        d.provider?.toLowerCase().includes(query)
      );
    }
    return filtered.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  }, [deadlines, selectedCategory, searchQuery]);

  const stats = useMemo(() => {
    const total = deadlines.length;
    const pending = deadlines.filter(d => d.status === 'pendiente').length;
    const overdue = deadlines.filter(d => d.status === 'vencido').length;
    const paid = deadlines.filter(d => d.status === 'pagado').length;
    const totalAmount = deadlines
      .filter(d => d.status === 'pendiente' && d.amount)
      .reduce((sum, d) => sum + (d.amount || 0), 0);
    const thisMonth = deadlines.filter(d => {
      const date = parseISO(d.dueDate);
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }).length;
    return { total, pending, overdue, paid, totalAmount, thisMonth };
  }, [deadlines]);

  const upcomingDeadlines = useMemo(() => {
    return deadlines
      .filter(d => d.status === 'pendiente' && isFuture(parseISO(d.dueDate)))
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .slice(0, 5);
  }, [deadlines]);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const updateStatus = (id: string, status: Status) => {
    setDeadlines(prev => prev.map(d => d.id === id ? { ...d, status } : d));
    showNotification(`Estado actualizado a "${getStatusLabel(status)}"`);
  };

  const deleteDeadline = (id: string) => {
    setDeadlines(prev => prev.filter(d => d.id !== id));
    setShowDetailModal(null);
    showNotification('Vencimiento eliminado correctamente');
  };

  const addDeadline = (deadline: Omit<Deadline, 'id' | 'createdAt'>) => {
    const newDeadline: Deadline = {
      ...deadline,
      id: Date.now().toString(),
      createdAt: new Date().toISOString().split('T')[0],
    };
    setDeadlines(prev => [...prev, newDeadline]);
    setShowAddModal(false);
    showNotification('Nuevo vencimiento agregado correctamente');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white flex">
      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="h-screen sticky top-0 bg-slate-900/80 backdrop-blur-xl border-r border-white/5 flex flex-col overflow-hidden z-30"
          >
            <div className="p-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <BellRing className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-lg tracking-tight">RecordApp</h1>
                <p className="text-xs text-slate-400">Gestión de Vencimientos</p>
              </div>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1">
              <NavItem icon={LayoutDashboard} label="Dashboard" active={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} />
              <NavItem icon={List} label="Lista Completa" active={activeView === 'list'} onClick={() => setActiveView('list')} />
              <NavItem icon={CalendarDays} label="Calendario" active={activeView === 'calendar'} onClick={() => setActiveView('calendar')} />

              <div className="pt-6 pb-2 px-3">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Categorías</p>
              </div>

              {categories.map(cat => {
                const Icon = categoryIcons[cat.icon];
                const count = deadlines.filter(d => d.category === cat.id && d.status === 'pendiente').length;
                return (
                  <button
                    key={cat.id}
                    onClick={() => { setSelectedCategory(cat.id); setActiveView('list'); }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${selectedCategory === cat.id ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center`} style={{ backgroundColor: `${cat.color}15` }}>
                      <Icon className="w-4 h-4" style={{ color: cat.color }} />
                    </div>
                    <span className="flex-1 text-left">{cat.label}</span>
                    {count > 0 && (
                      <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full">{count}</span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 m-3 rounded-2xl bg-gradient-to-br from-blue-600/20 to-violet-600/20 border border-blue-500/20">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-medium text-amber-400">Atención</span>
              </div>
              <p className="text-xs text-slate-300">
                Tienes <span className="text-white font-semibold">{stats.overdue}</span> vencimiento{stats.overdue !== 1 ? 's' : ''} y <span className="text-white font-semibold">{stats.pending}</span> pendiente{stats.pending !== 1 ? 's' : ''}.
              </p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 min-h-screen overflow-auto">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-slate-950/80 backdrop-blur-xl border-b border-white/5">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 rounded-xl hover:bg-white/5 transition-colors"
              >
                <Menu className="w-5 h-5 text-slate-400" />
              </button>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Buscar vencimientos..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 w-80 transition-all"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button className="relative p-2.5 rounded-xl hover:bg-white/5 transition-colors">
                <Bell className="w-5 h-5 text-slate-400" />
                {stats.overdue > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-slate-950 animate-pulse" />
                )}
              </button>
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl text-sm font-medium hover:shadow-lg hover:shadow-blue-500/25 transition-all duration-300 active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Vencimiento</span>
              </button>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-6">
          <AnimatePresence mode="wait">
            {activeView === 'dashboard' && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <DashboardView
                  stats={stats}
                  deadlines={deadlines}
                  upcomingDeadlines={upcomingDeadlines}
                  onUpdateStatus={updateStatus}
                  onViewDetail={setShowDetailModal}
                  setActiveView={setActiveView}
                  setSelectedCategory={setSelectedCategory}
                />
              </motion.div>
            )}
            {activeView === 'list' && (
              <motion.div
                key="list"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <ListView
                  deadlines={filteredDeadlines}
                  onUpdateStatus={updateStatus}
                  onViewDetail={setShowDetailModal}
                  selectedCategory={selectedCategory}
                  setSelectedCategory={setSelectedCategory}
                />
              </motion.div>
            )}
            {activeView === 'calendar' && (
              <motion.div
                key="calendar"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <CalendarView
                  deadlines={deadlines}
                  calendarMonth={calendarMonth}
                  setCalendarMonth={setCalendarMonth}
                  onViewDetail={setShowDetailModal}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Add Modal */}
      <AnimatePresence>
        {showAddModal && (
          <AddDeadlineModal
            onClose={() => setShowAddModal(false)}
            onAdd={addDeadline}
          />
        )}
      </AnimatePresence>

      {/* Detail Modal */}
      <AnimatePresence>
        {showDetailModal && (
          <DetailModal
            deadline={showDetailModal}
            onClose={() => setShowDetailModal(null)}
            onUpdateStatus={updateStatus}
            onDelete={deleteDeadline}
          />
        )}
      </AnimatePresence>

      {/* Notification Toast */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-800 border border-white/10 rounded-2xl px-5 py-3 shadow-2xl flex items-center gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-green-400" />
            <span className="text-sm">{notification}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ====== COMPONENTS ======

function NavItem({ icon: Icon, label, active, onClick }: { icon: any; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${active ? 'bg-white/10 text-white shadow-lg shadow-white/5' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
    >
      <Icon className="w-5 h-5" />
      <span>{label}</span>
    </button>
  );
}

function DashboardView({ stats, deadlines, upcomingDeadlines, onUpdateStatus, onViewDetail, setActiveView, setSelectedCategory }: any) {
  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-blue-600/20 via-violet-600/10 to-transparent border border-white/10 p-8">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80')] bg-cover bg-center opacity-10" />
        <div className="relative z-10">
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold mb-2"
          >
            Buenos días 👋
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-slate-300 text-lg"
          >
            Tienes <span className="text-blue-400 font-semibold">{stats.pending} vencimientos pendientes</span> este mes.
            {stats.overdue > 0 && <span className="text-red-400 font-semibold"> {stats.overdue} vencido{stats.overdue > 1 ? 's' : ''}.</span>}
          </motion.p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Pendientes"
          value={stats.pending.toString()}
          icon={Clock}
          color="blue"
          trend="+3 esta semana"
          trendUp={true}
        />
        <StatCard
          title="Vencidos"
          value={stats.overdue.toString()}
          icon={AlertTriangle}
          color="red"
          trend="Requiere atención"
          trendUp={false}
        />
        <StatCard
          title="Pagados este mes"
          value={stats.paid.toString()}
          icon={CheckCircle2}
          color="green"
          trend="Al día"
          trendUp={true}
        />
        <StatCard
          title="Monto Pendiente"
          value={`€${stats.totalAmount.toFixed(0)}`}
          icon={DollarSign}
          color="violet"
          trend="Próximo 30 días"
          trendUp={false}
        />
      </div>

      {/* Categories Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {categories.map((cat, index) => {
          const Icon = categoryIcons[cat.icon];
          const count = deadlines.filter((d: Deadline) => d.category === cat.id && d.status === 'pendiente').length;
          const amount = deadlines
            .filter((d: Deadline) => d.category === cat.id && d.status === 'pendiente' && d.amount)
            .reduce((sum: number, d: Deadline) => sum + (d.amount || 0), 0);
          return (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => { setSelectedCategory(cat.id); setActiveView('list'); }}
              className="group relative rounded-2xl bg-slate-800/50 border border-white/5 p-5 cursor-pointer hover:bg-slate-800/80 hover:border-white/10 transition-all duration-300 overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-5 group-hover:opacity-10 transition-opacity" style={{ backgroundColor: cat.color, transform: 'translate(30%, -30%)' }} />
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${cat.color}15` }}>
                  <Icon className="w-6 h-6" style={{ color: cat.color }} />
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
              </div>
              <h3 className="font-semibold text-white mb-1">{cat.label}</h3>
              <p className="text-sm text-slate-400">{count} pendiente{count !== 1 ? 's' : ''}</p>
              {amount > 0 && <p className="text-sm font-medium mt-2" style={{ color: cat.color }}>€{amount.toFixed(2)}</p>}
            </motion.div>
          );
        })}
      </div>

      {/* Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-slate-800/50 border border-white/5 p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-semibold">Próximos Vencimientos</h3>
            <button onClick={() => setActiveView('list')} className="text-sm text-blue-400 hover:text-blue-300 transition-colors">
              Ver todos →
            </button>
          </div>
          <div className="space-y-3">
            {upcomingDeadlines.map((deadline: Deadline, index: number) => {
              const catInfo = getCategoryInfo(deadline.category);
              const Icon = categoryIcons[catInfo.icon];
              const days = getDaysUntil(deadline.dueDate);
              return (
                <motion.div
                  key={deadline.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => onViewDetail(deadline)}
                  className="flex items-center gap-4 p-4 rounded-xl bg-slate-900/50 border border-white/5 hover:border-white/10 cursor-pointer transition-all group"
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${catInfo.color}15` }}>
                    <Icon className="w-5 h-5" style={{ color: catInfo.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{deadline.title}</p>
                    <p className="text-xs text-slate-400">{deadline.provider || catInfo.label}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-sm font-medium ${days <= 3 ? 'text-red-400' : days <= 7 ? 'text-amber-400' : 'text-slate-300'}`}>
                      {getDueDateLabel(deadline.dueDate)}
                    </p>
                    {deadline.amount && (
                      <p className="text-xs text-slate-500">€{deadline.amount.toFixed(2)}</p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Quick Actions / Summary */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-gradient-to-br from-blue-600/20 to-violet-600/20 border border-blue-500/20 p-6">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-400" />
              Resumen del Mes
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-300">Vencimientos este mes</span>
                <span className="font-semibold">{stats.thisMonth}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-300">Monto total</span>
                <span className="font-semibold">€{stats.totalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-300">Completados</span>
                <span className="font-semibold text-green-400">{stats.paid}</span>
              </div>
              <div className="w-full bg-slate-700/50 rounded-full h-2 mt-3">
                <div
                  className="bg-gradient-to-r from-blue-500 to-violet-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${stats.total > 0 ? (stats.paid / stats.total) * 100 : 0}%` }}
                />
              </div>
              <p className="text-xs text-slate-400 text-center">
                {stats.total > 0 ? Math.round((stats.paid / stats.total) * 100) : 0}% completado
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-800/50 border border-white/5 p-6">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-400" />
              Recordatorios
            </h3>
            <div className="space-y-2">
              {deadlines.filter((d: Deadline) => d.status === 'vencido').slice(0, 3).map((d: Deadline) => (
                <div key={d.id} className="flex items-center gap-2 p-2 rounded-lg bg-red-500/5 border border-red-500/10">
                  <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span className="text-xs text-slate-300 truncate">{d.title}</span>
                </div>
              ))}
              {deadlines.filter((d: Deadline) => d.status === 'vencido').length === 0 && (
                <p className="text-xs text-slate-500 text-center py-2">¡Sin vencimientos vencidos!</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, trend, trendUp }: { title: string; value: string; icon: any; color: string; trend: string; trendUp: boolean }) {
  const colorMap: Record<string, string> = {
    blue: 'from-blue-500/20 to-blue-600/5 border-blue-500/20',
    red: 'from-red-500/20 to-red-600/5 border-red-500/20',
    green: 'from-green-500/20 to-green-600/5 border-green-500/20',
    violet: 'from-violet-500/20 to-violet-600/5 border-violet-500/20',
  };
  const iconColorMap: Record<string, string> = {
    blue: 'text-blue-400',
    red: 'text-red-400',
    green: 'text-green-400',
    violet: 'text-violet-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`rounded-2xl bg-gradient-to-br ${colorMap[color]} border p-5`}
    >
      <div className="flex items-center justify-between mb-3">
        <Icon className={`w-5 h-5 ${iconColorMap[color]}`} />
        <div className={`flex items-center gap-1 text-xs ${trendUp ? 'text-green-400' : 'text-amber-400'}`}>
          {trendUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {trend}
        </div>
      </div>
      <p className="text-2xl font-bold mb-1">{value}</p>
      <p className="text-sm text-slate-400">{title}</p>
    </motion.div>
  );
}

function ListView({ deadlines, onUpdateStatus, onViewDetail, selectedCategory, setSelectedCategory }: any) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Todos los Vencimientos</h2>
          <p className="text-slate-400 text-sm mt-1">{deadlines.length} resultado{deadlines.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded-xl text-sm transition-all ${selectedCategory === 'all' ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
          >
            Todos
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-xl text-sm transition-all ${selectedCategory === cat.id ? 'text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
              style={selectedCategory === cat.id ? { backgroundColor: `${cat.color}20`, borderColor: `${cat.color}40`, borderWidth: 1 } : {}}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {deadlines.map((deadline: Deadline, index: number) => {
          const catInfo = getCategoryInfo(deadline.category);
          const Icon = categoryIcons[catInfo.icon];
          const days = getDaysUntil(deadline.dueDate);
          const isOverdue = deadline.status === 'vencido' || (deadline.status === 'pendiente' && days < 0);

          return (
            <motion.div
              key={deadline.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              onClick={() => onViewDetail(deadline)}
              className={`group relative rounded-2xl bg-slate-800/50 border p-5 cursor-pointer transition-all duration-300 hover:bg-slate-800/80 ${isOverdue ? 'border-red-500/30 hover:border-red-500/50' : 'border-white/5 hover:border-white/10'}`}
            >
              {isOverdue && <div className="absolute top-0 left-0 w-1 h-full bg-red-500 rounded-l-2xl" />}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${catInfo.color}15` }}>
                  <Icon className="w-6 h-6" style={{ color: catInfo.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold truncate">{deadline.title}</h3>
                    {deadline.recurring && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        Recurrente
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-400 truncate">{deadline.provider || deadline.description}</p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className={`text-sm font-medium ${days <= 3 && days >= 0 ? 'text-red-400' : days <= 7 && days >= 0 ? 'text-amber-400' : 'text-slate-300'}`}>
                      {getDueDateLabel(deadline.dueDate)}
                    </p>
                    <p className="text-xs text-slate-500">{format(parseISO(deadline.dueDate), "d MMM yyyy", { locale: es })}</p>
                  </div>
                  {deadline.amount && (
                    <div className="text-right pl-4 border-l border-white/10">
                      <p className="font-semibold">€{deadline.amount.toFixed(2)}</p>
                    </div>
                  )}
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(deadline.status)}`}>
                    {getStatusLabel(deadline.status)}
                  </span>
                  <span className={`px-2 py-1 rounded-full text-xs border ${getPriorityColor(deadline.priority)}`}>
                    {deadline.priority}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {deadlines.length === 0 && (
        <div className="text-center py-16">
          <Search className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-400">No se encontraron vencimientos</h3>
          <p className="text-sm text-slate-500 mt-1">Intenta ajustar los filtros o agregar un nuevo vencimiento</p>
        </div>
      )}
    </div>
  );
}

function CalendarView({ deadlines, calendarMonth, setCalendarMonth, onViewDetail }: any) {
  const monthStart = startOfMonth(calendarMonth);
  const monthEnd = endOfMonth(calendarMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startPadding = getDay(monthStart) === 0 ? 6 : getDay(monthStart) - 1;

  const getDeadlinesForDay = (day: Date) => {
    return deadlines.filter((d: Deadline) => isSameDay(parseISO(d.dueDate), day));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Calendario</h2>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))}
            className="p-2 rounded-xl hover:bg-white/5 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h3 className="text-lg font-semibold capitalize min-w-[200px] text-center">
            {format(calendarMonth, "MMMM yyyy", { locale: es })}
          </h3>
          <button
            onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}
            className="p-2 rounded-xl hover:bg-white/5 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-800/50 border border-white/5 overflow-hidden">
        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-white/5">
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(day => (
            <div key={day} className="p-3 text-center text-sm font-medium text-slate-400">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7">
          {/* Padding */}
          {Array.from({ length: startPadding }).map((_, i) => (
            <div key={`pad-${i}`} className="p-2 min-h-[100px] border-b border-r border-white/5 bg-slate-900/30" />
          ))}
          {/* Days */}
          {days.map(day => {
            const dayDeadlines = getDeadlinesForDay(day);
            const isCurrentDay = isToday(day);
            return (
              <div
                key={day.toISOString()}
                className={`p-2 min-h-[100px] border-b border-r border-white/5 transition-colors hover:bg-white/5 ${!isSameMonth(day, monthStart) ? 'bg-slate-900/50' : ''}`}
              >
                <span className={`text-sm inline-flex items-center justify-center w-7 h-7 rounded-full ${isCurrentDay ? 'bg-blue-500 text-white font-bold' : 'text-slate-300'}`}>
                  {format(day, 'd')}
                </span>
                <div className="mt-1 space-y-1">
                  {dayDeadlines.slice(0, 3).map((d: Deadline) => {
                    const catInfo = getCategoryInfo(d.category);
                    return (
                      <button
                        key={d.id}
                        onClick={() => onViewDetail(d)}
                        className="w-full text-left text-xs px-2 py-1 rounded-md truncate transition-opacity hover:opacity-80"
                        style={{ backgroundColor: `${catInfo.color}20`, color: catInfo.color }}
                      >
                        {d.title}
                      </button>
                    );
                  })}
                  {dayDeadlines.length > 3 && (
                    <p className="text-xs text-slate-500 px-2">+{dayDeadlines.length - 3} más</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 flex-wrap">
        {categories.map(cat => (
          <div key={cat.id} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
            <span className="text-sm text-slate-400">{cat.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AddDeadlineModal({ onClose, onAdd }: { onClose: () => void; onAdd: (d: any) => void }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'facturas' as Category,
    dueDate: format(addDays(new Date(), 7), 'yyyy-MM-dd'),
    amount: '',
    priority: 'media' as Priority,
    provider: '',
    recurring: false,
    recurringInterval: 'mensual' as 'mensual' | 'trimestral' | 'semestral' | 'anual',
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({
      ...form,
      amount: form.amount ? parseFloat(form.amount) : undefined,
      status: 'pendiente' as Status,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-slate-900 border border-white/10 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-xl font-bold">Nuevo Vencimiento</h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-300 mb-1.5 block">Título *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              placeholder="Ej: Factura de electricidad"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Categoría</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id} className="bg-slate-900">{cat.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Fecha de Vencimiento *</label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Monto (€)</label>
              <input
                type="number"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-300 mb-1.5 block">Prioridad</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                <option value="alta" className="bg-slate-900">Alta</option>
                <option value="media" className="bg-slate-900">Media</option>
                <option value="baja" className="bg-slate-900">Baja</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-300 mb-1.5 block">Proveedor / Entidad</label>
            <input
              type="text"
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value })}
              className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              placeholder="Ej: Endesa, Mapfre, Netflix..."
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-300 mb-1.5 block">Descripción</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-none h-20"
              placeholder="Detalles adicionales..."
            />
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.recurring}
                onChange={(e) => setForm({ ...form, recurring: e.target.checked })}
                className="w-4 h-4 rounded bg-white/5 border-white/20 text-blue-500 focus:ring-blue-500/50"
              />
              <span className="text-sm text-slate-300">Recurrente</span>
            </label>
            {form.recurring && (
              <select
                value={form.recurringInterval}
                onChange={(e) => setForm({ ...form, recurringInterval: e.target.value as any })}
                className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                <option value="mensual" className="bg-slate-900">Mensual</option>
                <option value="trimestral" className="bg-slate-900">Trimestral</option>
                <option value="semestral" className="bg-slate-900">Semestral</option>
                <option value="anual" className="bg-slate-900">Anual</option>
              </select>
            )}
          </div>
          <div>
            <label className="text-sm font-medium text-slate-300 mb-1.5 block">Notas</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              placeholder="Notas adicionales..."
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-white/10 text-sm font-medium hover:bg-white/5 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-sm font-medium hover:shadow-lg hover:shadow-blue-500/25 transition-all"
            >
              Crear Vencimiento
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

function DetailModal({ deadline, onClose, onUpdateStatus, onDelete }: { deadline: Deadline; onClose: () => void; onUpdateStatus: (id: string, status: Status) => void; onDelete: (id: string) => void }) {
  const catInfo = getCategoryInfo(deadline.category);
  const Icon = categoryIcons[catInfo.icon];
  const days = getDaysUntil(deadline.dueDate);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-slate-900 border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="relative p-6 pb-4" style={{ background: `linear-gradient(135deg, ${catInfo.color}15, transparent)` }}>
          <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-xl hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${catInfo.color}20` }}>
              <Icon className="w-7 h-7" style={{ color: catInfo.color }} />
            </div>
            <div>
              <h2 className="text-xl font-bold">{deadline.title}</h2>
              <p className="text-sm text-slate-400">{deadline.provider || catInfo.label}</p>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-xl bg-white/5">
              <p className="text-xs text-slate-500 mb-1">Fecha</p>
              <p className="text-sm font-medium">{format(parseISO(deadline.dueDate), "d 'de' MMMM, yyyy", { locale: es })}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5">
              <p className="text-xs text-slate-500 mb-1">Estado</p>
              <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(deadline.status)}`}>
                {getStatusLabel(deadline.status)}
              </span>
            </div>
            {deadline.amount && (
              <div className="p-3 rounded-xl bg-white/5">
                <p className="text-xs text-slate-500 mb-1">Monto</p>
                <p className="text-sm font-bold text-lg">€{deadline.amount.toFixed(2)}</p>
              </div>
            )}
            <div className="p-3 rounded-xl bg-white/5">
              <p className="text-xs text-slate-500 mb-1">Prioridad</p>
              <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium border ${getPriorityColor(deadline.priority)}`}>
                {deadline.priority}
              </span>
            </div>
          </div>

          {deadline.description && (
            <div className="p-3 rounded-xl bg-white/5">
              <p className="text-xs text-slate-500 mb-1">Descripción</p>
              <p className="text-sm">{deadline.description}</p>
            </div>
          )}

          {deadline.notes && (
            <div className="p-3 rounded-xl bg-white/5">
              <p className="text-xs text-slate-500 mb-1">Notas</p>
              <p className="text-sm">{deadline.notes}</p>
            </div>
          )}

          {deadline.recurring && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-500/5 border border-blue-500/10">
              <CircleDot className="w-4 h-4 text-blue-400" />
              <span className="text-sm text-blue-300">Recurrente - {deadline.recurringInterval}</span>
            </div>
          )}

          {/* Time indicator */}
          <div className={`p-3 rounded-xl flex items-center gap-3 ${days < 0 ? 'bg-red-500/10 border border-red-500/20' : days <= 3 ? 'bg-amber-500/10 border border-amber-500/20' : 'bg-white/5'}`}>
            <Clock className={`w-5 h-5 ${days < 0 ? 'text-red-400' : days <= 3 ? 'text-amber-400' : 'text-slate-400'}`} />
            <span className={`text-sm font-medium ${days < 0 ? 'text-red-300' : days <= 3 ? 'text-amber-300' : 'text-slate-300'}`}>
              {getDueDateLabel(deadline.dueDate)}
            </span>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            {deadline.status === 'pendiente' && (
              <button
                onClick={() => onUpdateStatus(deadline.id, 'pagado')}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm font-medium hover:bg-green-500/20 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                Marcar Pagado
              </button>
            )}
            {deadline.status === 'pendiente' && (
              <button
                onClick={() => onUpdateStatus(deadline.id, 'cancelado')}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-500/10 border border-slate-500/20 text-slate-400 text-sm font-medium hover:bg-slate-500/20 transition-colors"
              >
                <XCircle className="w-4 h-4" />
                Cancelar
              </button>
            )}
            <button
              onClick={() => onDelete(deadline.id)}
              className="px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
