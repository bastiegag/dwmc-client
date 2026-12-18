/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- Keyboard focus is required to scroll the carousel. */
import { type UIEvent, useRef, useState } from 'react'

import { ChevronLeft, ChevronRight } from 'lucide-react'

import type { Account } from '@/features/accounts/types/account.types'
import { calculateAccountsSummary } from '@/features/accounts/utils/calculate-accounts-summary'

import { formatCurrency } from '@/lib/format-currency'

type AccountsSummaryProps = {
    accounts: Account[]
}

export const AccountsSummary = ({ accounts }: AccountsSummaryProps) => {
    const summary = calculateAccountsSummary(accounts)
    const slides = [
        { label: 'Total net balance', value: summary.netBalance, format: 'currency' as const },
        {
            label: 'Total positive balances',
            value: summary.positiveBalances,
            format: 'currency' as const,
        },
        {
            label: 'Total negative balances',
            value: summary.negativeBalances,
            format: 'currency' as const,
        },
        {
            label: 'Savings goal progress',
            value: summary.savingsGoalProgress,
            format: 'percentage' as const,
        },
    ]
    const [activeIndex, setActiveIndex] = useState(0)
    const slidesRef = useRef<HTMLDivElement>(null)

    const showSlide = (index: number) => {
        const slidesElement = slidesRef.current
        if (slidesElement) {
            slidesElement.scrollTo({
                left: slidesElement.clientWidth * index,
                behavior: 'auto',
            })
        }
        setActiveIndex(index)
    }

    const handleScroll = (event: UIEvent<HTMLDivElement>) => {
        const { clientWidth, scrollLeft } = event.currentTarget
        if (clientWidth === 0) return

        setActiveIndex(
            Math.max(0, Math.min(slides.length - 1, Math.round(scrollLeft / clientWidth))),
        )
    }

    return (
        <section
            aria-label="Account financial summary"
            aria-roledescription="carousel"
            className="overflow-hidden rounded-2xl bg-primary text-primary-foreground"
        >
            <div
                ref={slidesRef}
                role="group"
                aria-label="Financial summary slides"
                tabIndex={0}
                onScroll={handleScroll}
                className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden motion-safe:scroll-smooth"
            >
                {slides.map(({ label, value, format }, index) => (
                    <div
                        key={label}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={`${index + 1} of ${slides.length}: ${label}`}
                        aria-hidden={activeIndex !== index}
                        aria-live={activeIndex === index ? 'polite' : undefined}
                        className="grid min-h-48 w-full shrink-0 snap-center place-content-center gap-2 px-6 py-8 text-center"
                    >
                        <p className="break-all text-4xl font-semibold leading-tight tabular-nums tracking-tight sm:text-5xl">
                            {format === 'percentage'
                                ? `${Math.round(value)}%`
                                : formatCurrency(value)}
                        </p>
                        <p className="text-sm font-medium sm:text-base">{label}</p>
                    </div>
                ))}
            </div>

            <div
                role="group"
                aria-label="Financial summary navigation"
                className="flex items-center justify-between px-3 pb-3"
            >
                <button
                    type="button"
                    aria-label="Previous summary"
                    disabled={activeIndex === 0}
                    onClick={() => showSlide(activeIndex - 1)}
                    className="grid size-11 shrink-0 place-items-center rounded-full text-primary-foreground hover:bg-primary-foreground/10 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                >
                    <ChevronLeft aria-hidden="true" className="size-5" />
                </button>

                <div className="flex items-center">
                    {slides.map(({ label }, index) => (
                        <button
                            key={label}
                            type="button"
                            aria-label={`Show ${label.toLowerCase()}`}
                            aria-pressed={activeIndex === index}
                            onClick={() => showSlide(index)}
                            className="grid size-11 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                        >
                            <span
                                aria-hidden="true"
                                className={`h-2 rounded-full bg-primary-foreground transition-[width,opacity] motion-reduce:transition-none ${
                                    activeIndex === index ? 'w-5 opacity-100' : 'w-2 opacity-50'
                                }`}
                            />
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    aria-label="Next summary"
                    disabled={activeIndex === slides.length - 1}
                    onClick={() => showSlide(activeIndex + 1)}
                    className="grid size-11 shrink-0 place-items-center rounded-full text-primary-foreground hover:bg-primary-foreground/10 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                >
                    <ChevronRight aria-hidden="true" className="size-5" />
                </button>
            </div>
        </section>
    )
}
