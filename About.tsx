import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { Link } from "wouter";

export default function About() {
  return (
    <div className="min-h-screen bg-black text-white font-sans overflow-y-auto relative">
      {/* Background Overlay */}
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-black to-black pointer-events-none z-0"></div>

      <div className="relative z-10 max-w-3xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="flex items-center gap-4 mb-12">
          <Link href="/">
            <Button variant="ghost" size="icon" className="rounded-full text-white/70 hover:text-white hover:bg-white/10">
              <ChevronLeft size={24} />
            </Button>
          </Link>
          <h1 className="text-3xl font-light tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 to-blue-400">
            SOBRE O FLOWAN
          </h1>
        </div>

        {/* Content */}
        <div className="space-y-12 text-lg font-light leading-relaxed text-white/80">
          
          {/* Intro */}
          <section className="space-y-4">
            <h2 className="text-4xl font-thin text-white mb-6">Deep Sea Flow State</h2>
            <p>
              <strong className="text-cyan-300 font-normal">FLOWAN</strong> é uma experiência interativa de "neuro-relaxamento" disfarçada de jogo. 
              Projetado para induzir o estado de <em>Flow</em> (fluxo mental), ele combina estética de alta fidelidade com mecânicas simples para acalmar a mente e aguçar o foco.
            </p>
          </section>

          {/* A Experiência */}
          <section className="bg-white/5 backdrop-blur-md p-8 rounded-3xl border border-white/10 shadow-2xl">
            <h3 className="text-2xl font-normal text-cyan-200 mb-4 flex items-center gap-3">
              <span className="text-3xl">🎮</span> A Experiência
            </h3>
            <p>
              O jogador mergulha em um ambiente digital onde gotas de "luz líquida" descem suavemente pela tela. 
              O objetivo não é apenas pontuar, mas criar harmonia. Ao tocar em cada gota, ela não desaparece simplesmente; 
              ela explode em partículas de luz e emite uma nota musical cristalina, criando uma melodia única e relaxante em tempo real.
            </p>
          </section>

          {/* Destaques */}
          <section className="space-y-8">
            <h3 className="text-2xl font-normal text-white mb-6 flex items-center gap-3">
              <span className="text-3xl">✨</span> Destaques & Funcionalidades
            </h3>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Visual */}
              <div className="bg-white/5 p-6 rounded-2xl border border-white/5 hover:border-cyan-500/30 transition-colors">
                <h4 className="text-xl text-cyan-300 mb-3 font-normal">Visual Premium & Imersivo</h4>
                <ul className="space-y-3 text-sm">
                  <li><strong className="text-white">Renderização Procedural:</strong> Gotas geradas matematicamente como esferas de luz pura, sem imagens estáticas.</li>
                  <li><strong className="text-white">Galeria de Ambientes:</strong> Personalize a atmosfera com fundos artísticos de alta resolução.</li>
                  <li><strong className="text-white">Interface de Vidro:</strong> Menus com Glassmorphism flutuam sobre o jogo com transparência real.</li>
                </ul>
              </div>

              {/* Áudio */}
              <div className="bg-white/5 p-6 rounded-2xl border border-white/5 hover:border-purple-500/30 transition-colors">
                <h4 className="text-xl text-purple-300 mb-3 font-normal">Áudio "Sparkling"</h4>
                <ul className="space-y-3 text-sm">
                  <li>Efeitos sonoros de alta frequência (cristal/vidro) que estimulam a atenção sem estresse.</li>
                  <li>Cada cor de gota (Ciano, Roxo, Verde) emite uma nota harmônica diferente para compor melodias.</li>
                </ul>
              </div>
            </div>

            {/* Mecânica */}
            <div className="bg-gradient-to-br from-cyan-900/20 to-blue-900/20 p-8 rounded-3xl border border-white/10">
              <h4 className="text-xl text-white mb-4 font-normal">Mecânica de Jogo</h4>
              <div className="space-y-4">
                <div>
                  <strong className="text-cyan-300 block mb-1">Modo Desafio</strong>
                  <p className="text-sm">Sistema de níveis progressivo. A cada 100 pontos, a velocidade aumenta suavemente, exigindo mais foco e reflexos.</p>
                </div>
                <div className="h-[1px] bg-white/10 w-full"></div>
                <div>
                  <strong className="text-green-300 block mb-1">Modo Zen</strong>
                  <p className="text-sm">Opção para desativar pontuação e "Game Over", transformando o app em uma ferramenta de meditação visual infinita.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Objetivo */}
          <section className="text-center py-12">
            <h3 className="text-3xl font-thin text-white mb-6">🎯 Objetivo</h3>
            <p className="text-xl italic text-white/60 max-w-2xl mx-auto">
              "FLOWAN não é sobre ganhar ou perder; é sobre entrar em sintonia. 
              É o 'fidget spinner' digital para a era da ansiedade, oferecendo uma pausa de beleza e ordem no caos do dia a dia."
            </p>
          </section>

          {/* Footer CTA */}
          <div className="flex justify-center pt-8">
            <Link href="/">
              <Button className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold px-12 py-6 rounded-full text-lg shadow-[0_0_20px_rgba(0,255,255,0.4)] transition-all hover:scale-105">
                Iniciar Fluxo
              </Button>
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
