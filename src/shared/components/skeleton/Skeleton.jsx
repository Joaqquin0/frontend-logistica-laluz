const VARIANT_CLASSES = {
  text: 'h-4 rounded-md',
  circle: 'rounded-full',
  rect: 'rounded-lg',
}

export function Skeleton({
  width,
  height,
  radius,
  variant = 'rect',
  className = '',
  style = {},
}) {
  const variantClass = VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.rect

  const inlineStyle = {
    ...(width !== undefined ? { width } : {}),
    ...(height !== undefined ? { height } : {}),
    ...(radius !== undefined ? { borderRadius: radius } : {}),
    ...style,
  }

  return (
    <span
      aria-hidden="true"
      className={`block skeleton-shimmer ${variantClass} ${className}`.trim()}
      style={inlineStyle}
    />
  )
}
