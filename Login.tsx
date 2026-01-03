import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { Brain, ArrowLeft, LogIn } from "lucide-react";
import { Link } from "wouter";

export default function Login() {
  const { isAuthenticated, loading } = useAuth();
  
  const handleLogin = () => {
    window.location.href = getLoginUrl();
  };
  const [, navigate] = useLocation();

  useEffect(() => {
    if (isAuthenticated && !loading) {
      navigate("/");
    }
  }, [isAuthenticated, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-pulse text-cyan-400">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-black flex flex-col items-center justify-center text-white p-4">
      {/* Back Button */}
      <Link href="/" className="absolute top-4 left-4">
        <Button variant="ghost" size="sm" className="text-white/70 hover:text-white">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar
        </Button>
      </Link>

      {/* Login Card */}
      <div className="backdrop-blur-xl bg-white/5 rounded-3xl p-8 border border-white/10 max-w-md w-full text-center">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center mx-auto mb-6">
          <Brain className="w-10 h-10 text-cyan-400" />
        </div>

        <h1 className="text-3xl font-light tracking-[0.3em] mb-2">FLOWAN</h1>
        <p className="text-white/60 mb-8">Entre para salvar seu progresso e competir no ranking global</p>

        <Button 
          onClick={handleLogin}
          className="w-full py-6 bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-600 hover:to-purple-600 text-white font-medium rounded-xl transition-all"
        >
          <LogIn className="w-5 h-5 mr-2" />
          Entrar com Manus
        </Button>

        <p className="text-xs text-white/40 mt-6">
          Ao entrar, você concorda com nossos Termos de Uso e Política de Privacidade
        </p>
      </div>

      {/* Features */}
      <div className="mt-12 grid grid-cols-3 gap-8 max-w-2xl">
        <FeatureItem 
          title="Salve seu Progresso" 
          description="Suas pontuações e conquistas ficam salvas na nuvem"
        />
        <FeatureItem 
          title="Ranking Global" 
          description="Compita com jogadores do mundo todo"
        />
        <FeatureItem 
          title="Conquistas" 
          description="Desbloqueie badges e acompanhe sua evolução"
        />
      </div>
    </div>
  );
}

function FeatureItem({ title, description }: { title: string; description: string }) {
  return (
    <div className="text-center">
      <p className="font-medium text-sm mb-1">{title}</p>
      <p className="text-xs text-white/50">{description}</p>
    </div>
  );
}
