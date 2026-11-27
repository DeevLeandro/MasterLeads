export function Logo({ size = 38 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ borderRadius: '10px', display: 'block', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}
    >
      <defs>
        {/* Fundo Azul TIM */}
        <linearGradient id="bg-blue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a4d9e" />
          <stop offset="100%" stopColor="#00327a" />
        </linearGradient>

        {/* Gradiente Prata Metálico */}
        <linearGradient id="silver" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fdfdfd" />
          <stop offset="30%" stopColor="#d1d5db" />
          <stop offset="70%" stopColor="#9ca3af" />
          <stop offset="100%" stopColor="#e5e7eb" />
        </linearGradient>

        {/* Gradiente Dourado */}
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="40%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#854d0e" />
        </linearGradient>

        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="1" dy="2" stdDeviation="2" floodColor="#000" floodOpacity="0.4" />
        </filter>
      </defs>

      {/* Fundo do quadrado azul */}
      <rect width="100" height="100" rx="12" fill="url(#bg-blue)" />

      {/* Círculo Prata */}
      <circle cx="50" cy="50" r="34" fill="url(#silver)" filter="url(#shadow)" />
      
      {/* Aro interno do círculo prata para dar profundidade */}
      <circle cx="50" cy="50" r="30" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1.5" fill="none" />

      {/* Recorte (a "boca" do Pac-Man) apontando para a esquerda */}
      <path
        d="M 50 50 L 15 20 A 38 38 0 0 0 15 80 Z"
        fill="url(#bg-blue)"
      />

      {/* Triângulo Dourado (Play) à esquerda */}
      <path
        d="M 22 34 L 44 50 L 22 66 Z"
        fill="url(#gold)"
        filter="url(#shadow)"
        stroke="#b45309"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}