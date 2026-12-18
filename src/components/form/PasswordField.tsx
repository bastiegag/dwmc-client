import { forwardRef, type InputHTMLAttributes, useState } from 'react'

import { Eye, EyeOff } from 'lucide-react'

import { Button, Input } from '@/components/ui'

import { cn } from '@/lib/utils'

import { FormField } from './FormField'

export interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
    id: string
    label: string
    error?: string
    description?: string
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
    (
        {
            id,
            label,
            error,
            description,
            required,
            disabled,
            readOnly,
            className,
            'aria-describedby': ariaDescribedBy,
            'aria-invalid': ariaInvalid,
            'aria-label': ariaLabel,
            'aria-labelledby': ariaLabelledBy,
            'aria-required': ariaRequired,
            ...props
        },
        ref,
    ) => {
        const [visible, setVisible] = useState(false)

        return (
            <FormField
                id={id}
                label={label}
                error={error}
                description={description}
                required={required}
                disabled={disabled}
                aria-describedby={ariaDescribedBy}
                aria-invalid={ariaInvalid}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledBy}
                aria-required={ariaRequired}
            >
                {(controlProps) => (
                    <div className="relative">
                        <Input
                            {...props}
                            {...controlProps}
                            ref={ref}
                            type={visible ? 'text' : 'password'}
                            readOnly={readOnly}
                            className={cn('pr-11', className)}
                        />

                        <Button
                            type="button"
                            variant="link"
                            color="default"
                            size="sm"
                            icon
                            disabled={controlProps.disabled}
                            aria-label={visible ? 'Hide password' : 'Show password'}
                            aria-pressed={visible}
                            onClick={() => setVisible((value) => !value)}
                            className="absolute top-1/2 -translate-y-1/2 right-1"
                        >
                            {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                        </Button>
                    </div>
                )}
            </FormField>
        )
    },
)

PasswordField.displayName = 'PasswordField'
