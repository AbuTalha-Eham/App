import Link from "next/link";
import {
  Sparkles,
  Users,
  FileText,
  CalendarDays,
  Receipt,
  Send,
  Images,
  LayoutDashboard,
  ArrowRight,
  Check,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import { formatCurrency } from "@/lib/utils";

const FEATURES = [
  {
    icon: Users,
    title: "Customer management",
    description: "A clean CRM with service history, notes, and contact tracking.",
  },
  {
    icon: FileText,
    title: "AI estimate generator",
    description: "Describe the job; get a professional scope of work and priced line items.",
  },
  {
    icon: CalendarDays,
    title: "Job scheduling",
    description: "Drag-and-drop calendar with crew assignment and status tracking.",
  },
  {
    icon: Receipt,
    title: "Invoicing & payments",
    description: "Generate invoices, track payments, and chase outstanding balances.",
  },
  {
    icon: Send,
    title: "AI follow-ups",
    description: "Automatic estimate reminders, review requests, and re-engagement.",
  },
  {
    icon: Images,
    title: "Project gallery",
    description: "Showcase before & after photos with a shareable customer portal.",
  },
  {
    icon: Sparkles,
    title: "AI business assistant",
    description: "Ask in plain English: \u201cShow unpaid invoices\u201d or \u201csummarize revenue.\u201d",
  },
  {
    icon: LayoutDashboard,
    title: "Insightful dashboard",
    description: "Revenue, conversion rates, job status, and upcoming tasks at a glance.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              Sign in
            </Link>
            <Link href="/signup" className={buttonVariants({ size: "sm" })}>
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
          <div className="relative mx-auto max-w-4xl px-4 py-24 text-center sm:px-6 sm:py-32">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-sm text-muted-foreground shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              AI Operations Assistant for service businesses
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
              Run your service business
              <span className="bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent">
                {" "}
                on autopilot
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
              OpsPilot AI helps painters, tree care, landscapers, roofers, cleaners, and
              contractors win more jobs — with AI estimates, scheduling, invoicing, and automated
              follow-ups in one place.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/signup" className={buttonVariants({ size: "lg" })}>
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/dashboard" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Try the live demo
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              No credit card required · Works instantly in demo mode
            </p>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              Everything you need to operate
            </h2>
            <p className="mt-3 text-muted-foreground">
              One tool that replaces the spreadsheet, the notebook, and the late-night admin.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-xl border border-border bg-card p-5 shadow-sm">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-semibold text-foreground">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{f.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">Simple pricing</h2>
            <p className="mt-3 text-muted-foreground">Start free in demo mode. Upgrade when you&apos;re ready.</p>
          </div>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`flex flex-col rounded-2xl border bg-card p-6 ${
                  plan.highlighted ? "border-primary shadow-md" : "border-border shadow-sm"
                }`}
              >
                {plan.highlighted ? (
                  <span className="mb-2 w-fit rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                    Most popular
                  </span>
                ) : null}
                <h3 className="font-semibold text-foreground">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                <p className="mt-4 text-3xl font-bold text-foreground">
                  {formatCurrency(plan.priceMonthly, { cents: false })}
                  <span className="text-base font-normal text-muted-foreground">/mo</span>
                </p>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  className={buttonVariants({
                    variant: plan.highlighted ? "default" : "outline",
                    className: "mt-6",
                  })}
                >
                  Get started
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 px-6 py-14 text-center shadow-lg">
            <h2 className="text-3xl font-bold tracking-tight text-white">
              Ready to stop drowning in admin?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-indigo-100">
              Explore the full product with realistic sample data — no signup needed.
            </p>
            <Link
              href="/dashboard"
              className={buttonVariants({
                size: "lg",
                className: "mt-7 bg-white text-indigo-700 hover:bg-white/90",
              })}
            >
              Open the demo <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <Logo />
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} OpsPilot AI. Built for service businesses.
          </p>
        </div>
      </footer>
    </div>
  );
}
