import signBackground from '../../assets/sign.jpg'
import { GradientText } from '@/components/ui/gradient-text'
import { SparklesText } from "@/components/ui/sparkles-text"

const AuthLayout = ({ children }) => {
  return (
    <main
      className="relative flex min-h-screen flex-col items-center justify-center gap-8 overflow-x-hidden p-4"
    >
      <img
        src={signBackground}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <SparklesText sparklesCount={5}>
        <h1 className="relative z-10 text-center text-4xl font-semibold tracking-tight text-indigo-900 sm:text-5xl lg:text-5xl">
          Discover the World with{' '}
          <GradientText text="Nexis" glow />
        </h1>
      </SparklesText>

      <section
        aria-label="Authentication form"
        className="relative z-10 min-h-100 w-full max-w-md rounded-2xl border border-t-sky-400/70 border-r-violet-400/70 border-b-pink-700/50 border-l-emerald-400/70 bg-white/10 p-8 shadow-xl backdrop-blur-3xl"
      >
        {children}
      </section>
    </main>
  )
}

export default AuthLayout
