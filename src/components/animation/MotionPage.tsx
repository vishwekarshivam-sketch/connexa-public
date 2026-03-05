'use client'

import { createElement, type HTMLAttributes, type ReactNode } from 'react'
import clsx from 'clsx'
import { useReducedMotion } from '@/lib/animation/useReducedMotion'

type MotionVariant = 'fade-up' | 'slide-up' | 'slide-right' | 'dissolve'

type MotionPageProps = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'main' | 'section'
  children?: ReactNode
  variant?: MotionVariant
}

export function MotionPage({
  as = 'div',
  children,
  className,
  variant = 'fade-up',
  ...props
}: MotionPageProps) {
  const reduced = useReducedMotion()

  return createElement(
    as,
    {
      ...props,
      className: clsx(
        'route-motion',
        `route-motion--${variant}`,
        reduced && 'route-motion--reduced',
        className,
      ),
      'data-reduced-motion': reduced ? 'true' : 'false',
    },
    children,
  )
}
