import { expect, type Locator, type Page } from '@playwright/test'

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const chooseOption = async (page: Page, label: string, option: string) => {
    const select = page.getByRole('combobox', { name: label })
    if (await select.count()) {
        await select.click()
        await page.getByRole('option', { name: option, exact: true }).click()
        return
    }

    if (label === 'Type') {
        const radio = page.getByRole('radio', { name: option, exact: true })
        if (await radio.count()) {
            await radio.click()
            return
        }
    }

    const title = /account/i.test(label)
        ? 'Select account'
        : /category/i.test(label)
          ? 'Select category'
          : `Select ${label.toLowerCase()}`
    const trigger = page.getByRole('button', {
        name: new RegExp(`^${escapeRegExp(label)}(?:: .*)?$`),
    })
    await trigger.click()
    await page
        .getByRole('dialog', { name: title })
        .getByRole('radio', { name: option, exact: true })
        .click()
}

export const chooseIconOption = async (page: Page, label: string, option: string) => {
    const radio = page.getByRole('radio', { name: option, exact: true })
    if (await radio.count()) {
        await radio.click()
        return
    }

    await page
        .getByRole('button', {
            name: new RegExp(`^${escapeRegExp(label)}: .+$`),
        })
        .click()
    await page
        .getByRole('dialog', { name: 'Choose icon' })
        .getByRole('radio', { name: option, exact: true })
        .click()
}

const formatCalendarDateLabel = (date: string) => {
    const [yearText, monthText, dayText] = date.split('-')
    const year = Number(yearText)
    const month = Number(monthText)
    const day = Number(dayText)
    const remainder = day % 100
    const suffix =
        remainder >= 11 && remainder <= 13
            ? 'th'
            : day % 10 === 1
              ? 'st'
              : day % 10 === 2
                ? 'nd'
                : day % 10 === 3
                  ? 'rd'
                  : 'th'
    const monthName = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(
        new Date(year, month - 1, 1),
    )

    return `${monthName} ${day}${suffix}, ${year}`
}

export const selectDate = async (page: Page, form: Locator, date: string) => {
    const dateField = form.getByRole('button', { name: 'Date', exact: true })
    const dateNavigator = form.getByRole('button', { name: /^Choose transaction date/ })
    const trigger = (await dateField.count()) ? dateField : dateNavigator
    await trigger.click()
    await page
        .getByRole('dialog', { name: 'Choose date' })
        .getByRole('button', { name: new RegExp(escapeRegExp(formatCalendarDateLabel(date))) })
        .click()
}

export const waitForDrawerAnimation = async (dialog: Locator) => {
    const hasRunningTransition = () =>
        dialog.evaluate((element) =>
            element
                .getAnimations()
                .some(
                    (animation) =>
                        animation instanceof CSSTransition && animation.playState === 'running',
                ),
        )

    await expect.poll(hasRunningTransition).toBe(true)
    await expect.poll(hasRunningTransition).toBe(false)
}

export const observeNestedDrawerTransition = (page: Page) =>
    page.evaluate(
        () =>
            new Promise<{
                startTop: number
                nextTop: number
                viewportHeight: number
                duration: string
            } | null>((resolve) => {
                const timeout = window.setTimeout(() => {
                    document.removeEventListener('transitionrun', onTransitionRun, true)
                    resolve(null)
                }, 1500)
                const onTransitionRun = (event: Event) => {
                    const target = event.target
                    const transitionEvent = event as TransitionEvent
                    if (
                        !(target instanceof HTMLElement) ||
                        !target.matches('[role="dialog"][data-nested]') ||
                        transitionEvent.propertyName !== 'translate'
                    ) {
                        return
                    }

                    window.clearTimeout(timeout)
                    document.removeEventListener('transitionrun', onTransitionRun, true)
                    const startTop = target.getBoundingClientRect().top
                    const duration = getComputedStyle(target).transitionDuration
                    window.requestAnimationFrame(() =>
                        window.requestAnimationFrame(() =>
                            resolve({
                                startTop,
                                nextTop: target.getBoundingClientRect().top,
                                viewportHeight: window.innerHeight,
                                duration,
                            }),
                        ),
                    )
                }

                document.addEventListener('transitionrun', onTransitionRun, true)
            }),
    )
