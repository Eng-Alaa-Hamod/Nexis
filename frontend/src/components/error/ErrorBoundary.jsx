import { ErrorBoundary } from "react-error-boundary";
import signBackground from "@/assets/sign.jpg";

const ErrorFallback = ({ resetErrorBoundary }) => (
    <main
        role="alert"
        className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-6 py-16 text-white"
    >
        <img
            src={signBackground}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div
            className="absolute inset-0 -z-10 bg-slate-950/65"
            aria-hidden="true"
        />
        <div
            className="absolute -right-32 -top-40 -z-10 h-96 w-96 rounded-full bg-cyan-400/30 blur-[120px]"
            aria-hidden="true"
        />
        <div
            className="absolute -bottom-48 -left-32 -z-10 h-120 w-120 rounded-full bg-violet-500/30 blur-[140px]"
            aria-hidden="true"
        />

        <section className="mx-auto flex max-w-xl flex-col items-center rounded-3xl border border-white/10 bg-slate-950/75 px-6 py-12 text-center shadow-2xl backdrop-blur-md sm:px-12">
            <p className="mb-3 text-sm font-semibold tracking-[0.3em] text-cyan-200 uppercase">
                Something went wrong
            </p>
            <h1 className="text-3xl font-bold sm:text-5xl">
                We couldn&apos;t load this page
            </h1>
            <p className="mt-4 max-w-md text-base leading-7 text-slate-300">
                An unexpected error occurred. Please try again or refresh the
                page.
            </p>
            <button
                type="button"
                onClick={resetErrorBoundary}
                className="mt-8 rounded-full bg-linear-to-l from-cyan-500 to-violet-600 px-6 py-3 font-semibold text-white shadow-lg shadow-cyan-950/40 transition hover:scale-[1.03] hover:shadow-cyan-500/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200"
            >
                Try again
            </button>
        </section>
    </main>
);

const ErrorBoundaryComponent = ({ children }) => (
    <ErrorBoundary
        fallbackRender={({ resetErrorBoundary }) => (
            <ErrorFallback resetErrorBoundary={resetErrorBoundary} />
        )}
    >
        {children}
    </ErrorBoundary>
);

export default ErrorBoundaryComponent;
