import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { 
  ArrowLeft, 
  Trophy, 
  Flame, 
  Target, 
  Clock, 
  Zap,
  Award,
  TrendingUp,
  Calendar,
  Star,
  Crown,
  Medal,
  Brain,
  Heart
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";

// ============================================
// ACHIEVEMENT DEFINITIONS
// ============================================
const ACHIEVEMENTS = [
  { id: 'first_game', name: 'Primeiro Passo', description: 'Complete sua primeira sessão', icon: Star, color: '#22c55e', requirement: 1 },
  { id: 'score_100', name: 'Centenário', description: 'Alcance 100 pontos em uma sessão', icon: Target, color: '#3b82f6', requirement: 100 },
  { id: 'score_500', name: 'Mestre do Flow', description: 'Alcance 500 pontos em uma sessão', icon: Crown, color: '#eab308', requirement: 500 },
  { id: 'score_1000', name: 'Lenda', description: 'Alcance 1000 pontos em uma sessão', icon: Trophy, color: '#f59e0b', requirement: 1000 },
  { id: 'streak_3', name: 'Consistente', description: '3 dias consecutivos jogando', icon: Flame, color: '#ef4444', requirement: 3 },
  { id: 'streak_7', name: 'Dedicado', description: '7 dias consecutivos jogando', icon: Flame, color: '#f97316', requirement: 7 },
  { id: 'streak_30', name: 'Inabalável', description: '30 dias consecutivos jogando', icon: Flame, color: '#dc2626', requirement: 30 },
  { id: 'zen_master', name: 'Mestre Zen', description: 'Complete 10 sessões no Modo Zen', icon: Brain, color: '#8b5cf6', requirement: 10 },
  { id: 'collector_100', name: 'Colecionador', description: 'Colete 100 gotas no total', icon: Heart, color: '#ec4899', requirement: 100 },
  { id: 'collector_1000', name: 'Obsessivo', description: 'Colete 1000 gotas no total', icon: Heart, color: '#db2777', requirement: 1000 },
  { id: 'level_5', name: 'Evoluindo', description: 'Alcance o nível 5', icon: TrendingUp, color: '#06b6d4', requirement: 5 },
  { id: 'level_10', name: 'Transcendente', description: 'Alcance o nível 10', icon: Zap, color: '#14b8a6', requirement: 10 },
];

export default function Dashboard() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();

  // Fetch user stats
  const { data: stats, isLoading: statsLoading } = trpc.game.getStats.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  // Fetch leaderboard
  const { data: leaderboard, isLoading: leaderboardLoading } = trpc.game.getLeaderboard.useQuery(
    { limit: 10 },
    { enabled: isAuthenticated }
  );

  // Fetch recent sessions for chart
  const { data: sessions, isLoading: sessionsLoading } = trpc.game.getRecentSessions.useQuery(
    { limit: 30 },
    { enabled: isAuthenticated }
  );

  // Calculate streak (simplified - would need backend logic for accurate calculation)
  const calculateStreak = () => {
    if (!sessions || sessions.length === 0) return 0;
    // This is a simplified version - real implementation would check consecutive days
    return Math.min(sessions.length, 7);
  };

  // Check achievements
  const getUnlockedAchievements = () => {
    if (!stats) return [];
    
    const unlocked: string[] = [];
    
    if (stats.totalSessions >= 1) unlocked.push('first_game');
    if (stats.highScore >= 100) unlocked.push('score_100');
    if (stats.highScore >= 500) unlocked.push('score_500');
    if (stats.highScore >= 1000) unlocked.push('score_1000');
    if (stats.totalDropsCollected >= 100) unlocked.push('collector_100');
    if (stats.totalDropsCollected >= 1000) unlocked.push('collector_1000');
    // Level achievements would need max level tracking in stats
    // For now, we'll skip these or use session data
    
    const streak = calculateStreak();
    if (streak >= 3) unlocked.push('streak_3');
    if (streak >= 7) unlocked.push('streak_7');
    if (streak >= 30) unlocked.push('streak_30');
    
    return unlocked;
  };

  // Prepare chart data
  const chartData = sessions?.slice().reverse().map((session, index) => ({
    name: `Sessão ${index + 1}`,
    score: session.score,
    level: session.level,
    date: new Date(session.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  })) || [];

  if (loading || statsLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-pulse text-cyan-400">Carregando...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white p-4">
        <Brain className="w-16 h-16 text-cyan-400 mb-4" />
        <h1 className="text-2xl font-light tracking-wider mb-4">Dashboard</h1>
        <p className="text-white/60 mb-8 text-center">Faça login para ver suas estatísticas e conquistas</p>
        <Link href="/login">
          <Button className="bg-cyan-500 hover:bg-cyan-600">
            Fazer Login
          </Button>
        </Link>
      </div>
    );
  }

  const unlockedAchievements = getUnlockedAchievements();
  const streak = calculateStreak();

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-black text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-black/50 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-white/70 hover:text-white">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar ao Jogo
            </Button>
          </Link>
          <h1 className="text-xl font-light tracking-[0.3em]">DASHBOARD</h1>
          <div className="w-24" /> {/* Spacer */}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Welcome & Streak */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Welcome Card */}
          <div className="md:col-span-2 backdrop-blur-xl bg-white/5 rounded-2xl p-6 border border-white/10">
            <h2 className="text-2xl font-light mb-2">
              Olá, <span className="text-cyan-400">{user?.name || 'Jogador'}</span>
            </h2>
            <p className="text-white/60">Continue sua jornada de foco e relaxamento</p>
          </div>

          {/* Streak Card */}
          <div className="backdrop-blur-xl bg-gradient-to-br from-orange-500/20 to-red-500/20 rounded-2xl p-6 border border-orange-500/30">
            <div className="flex items-center gap-3 mb-2">
              <Flame className="w-8 h-8 text-orange-400" />
              <div>
                <p className="text-xs uppercase tracking-wider text-orange-300/70">Ofensiva</p>
                <p className="text-3xl font-light">{streak} <span className="text-lg text-white/50">dias</span></p>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard 
            icon={Trophy} 
            label="Recorde" 
            value={stats?.highScore || 0} 
            color="text-yellow-400"
          />
          <StatCard 
            icon={Target} 
            label="Tempo Total" 
            value={Math.floor((stats?.totalPlayTime || 0) / 60)} 
            color="text-cyan-400"
            suffix="min"
          />
          <StatCard 
            icon={Zap} 
            label="Gotas Coletadas" 
            value={stats?.totalDropsCollected || 0} 
            color="text-purple-400"
          />
          <StatCard 
            icon={Clock} 
            label="Sessões" 
            value={stats?.totalSessions || 0} 
            color="text-green-400"
          />
        </section>

        {/* Chart */}
        <section className="backdrop-blur-xl bg-white/5 rounded-2xl p-6 border border-white/10">
          <h3 className="text-lg font-light tracking-wider mb-6 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-cyan-400" />
            Evolução de Pontuação
          </h3>
          
          {chartData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00ffff" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#00ffff" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#ffffff50" 
                    tick={{ fill: '#ffffff50', fontSize: 12 }}
                  />
                  <YAxis 
                    stroke="#ffffff50" 
                    tick={{ fill: '#ffffff50', fontSize: 12 }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#000000dd', 
                      border: '1px solid #ffffff20',
                      borderRadius: '8px'
                    }}
                    labelStyle={{ color: '#ffffff80' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="score" 
                    stroke="#00ffff" 
                    fillOpacity={1} 
                    fill="url(#colorScore)" 
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-white/40">
              Jogue algumas sessões para ver seu progresso aqui
            </div>
          )}
        </section>

        {/* Achievements */}
        <section className="backdrop-blur-xl bg-white/5 rounded-2xl p-6 border border-white/10">
          <h3 className="text-lg font-light tracking-wider mb-6 flex items-center gap-2">
            <Award className="w-5 h-5 text-yellow-400" />
            Conquistas ({unlockedAchievements.length}/{ACHIEVEMENTS.length})
          </h3>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {ACHIEVEMENTS.map((achievement) => {
              const isUnlocked = unlockedAchievements.includes(achievement.id);
              const Icon = achievement.icon;
              
              return (
                <div 
                  key={achievement.id}
                  className={`relative p-4 rounded-xl border transition-all ${
                    isUnlocked 
                      ? 'bg-white/10 border-white/20' 
                      : 'bg-white/5 border-white/5 opacity-50'
                  }`}
                >
                  <div 
                    className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${
                      isUnlocked ? 'bg-white/10' : 'bg-white/5'
                    }`}
                    style={{ color: isUnlocked ? achievement.color : '#ffffff30' }}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <p className="font-medium text-sm">{achievement.name}</p>
                  <p className="text-xs text-white/50 mt-1">{achievement.description}</p>
                  
                  {isUnlocked && (
                    <div className="absolute top-2 right-2">
                      <div className="w-2 h-2 rounded-full bg-green-400" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Leaderboard */}
        <section className="backdrop-blur-xl bg-white/5 rounded-2xl p-6 border border-white/10">
          <h3 className="text-lg font-light tracking-wider mb-6 flex items-center gap-2">
            <Crown className="w-5 h-5 text-yellow-400" />
            Ranking Global
          </h3>
          
          {leaderboard && leaderboard.length > 0 ? (
            <div className="space-y-2">
              {leaderboard.map((entry, index) => (
                <div 
                  key={entry.id}
                  className={`flex items-center gap-4 p-3 rounded-lg ${
                    entry.userId === user?.id 
                      ? 'bg-cyan-500/20 border border-cyan-500/30' 
                      : 'bg-white/5'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                    index === 0 ? 'bg-yellow-500 text-black' :
                    index === 1 ? 'bg-gray-400 text-black' :
                    index === 2 ? 'bg-orange-600 text-white' :
                    'bg-white/10 text-white/50'
                  }`}>
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{entry.userName || 'Anônimo'}</p>
                    <p className="text-xs text-white/50">Nível {entry.level}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-light text-cyan-400">{entry.score}</p>
                    <p className="text-xs text-white/50">pontos</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-white/40 py-8">
              Nenhum registro no ranking ainda. Seja o primeiro!
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

// ============================================
// STAT CARD COMPONENT
// ============================================
interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number;
  color: string;
  suffix?: string;
}

function StatCard({ icon: Icon, label, value, color, suffix }: StatCardProps) {
  return (
    <div className="backdrop-blur-xl bg-white/5 rounded-2xl p-4 border border-white/10">
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-5 h-5 ${color}`} />
        <span className="text-xs uppercase tracking-wider text-white/50">{label}</span>
      </div>
      <p className="text-2xl font-light">
        {value.toLocaleString('pt-BR')}
        {suffix && <span className="text-sm text-white/50 ml-1">{suffix}</span>}
      </p>
    </div>
  );
}
