
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import signBackground from '../assets/sign.jpg'
import { GradientText } from '@/components/ui/gradient-text'

const ErrorPage = () => {
  return (
    <main
      className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-6 py-16 text-white"
    >
      <img
        src={signBackground}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 -z-20 h-full w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-slate-950/65" aria-hidden="true" />
      <div
        className="absolute -right-32 -top-40 -z-10 h-96 w-96 rounded-full bg-cyan-400/30 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-48 -left-32 -z-10 h-120 w-120 rounded-full bg-violet-500/30 blur-[140px]"
        aria-hidden="true"
      />

      <section className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <p className="mb-2 text-sm font-semibold tracking-[0.3em] text-cyan-200 uppercase">
          PAGE NOT FOUND
        </p>
        {/* <h1 className="bg-linear-to-l from-cyan-200 via-sky-400 to-violet-400 bg-clip-text text-[clamp(10rem,34vw,22rem)] leading-[0.78] font-black tracking-[-0.08em] text-transparent drop-shadow-[0_0_45px_rgba(56,189,248,0.2)]">
          404
        </h1> */}
        <GradientText glow text="404" className="text-[clamp(10rem,34vw,22rem)] leading-[0.78] font-black tracking-[-0.08em] text-transparent drop-shadow-[0_0_45px_rgba(56,189,248,0.2)]" />
        <h2 className="mt-10 text-2xl font-bold sm:text-3xl">
          Looks like you took a wrong turn
        </h2>
        <p className="mt-3 max-w-md text-base leading-7 text-slate-300 sm:text-lg">
          The page you’re looking for doesn’t exist or may have been moved.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-linear-to-l from-cyan-500 to-violet-600 px-6 py-3 font-semibold text-white shadow-lg shadow-cyan-950/40 transition hover:scale-[1.03] hover:shadow-cyan-500/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Back to home
        </Link>
      </section>
    </main>
  )
}

export default ErrorPage
