import { Trash2 } from 'lucide-react'

import { Button, type ButtonProps } from '@/components/ui/actions/Button'

import { cn } from '@/lib/utils'

type FormDeleteButtonProps = Omit<ButtonProps, 'children' | 'icon' | 'variant' | 'color'> & {
    label: string
}

export const FormDeleteButton = ({ label, className, ...props }: FormDeleteButtonProps) => (
    <Button
        {...props}
        type="button"
        variant="link"
        color="destructive"
        icon
        className={cn('size-11 min-h-11 rounded-full', className)}
        aria-label={label}
    >
        <Trash2 aria-hidden="true" />
    </Button>
)
