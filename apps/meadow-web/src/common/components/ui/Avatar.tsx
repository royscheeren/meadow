import { cn } from '../../utils/cn.js'

function addressToColors(address: string): [string, string] {
  const hex = address.replace(/^0x/, '').toLowerCase()
  const h1 = parseInt(hex.slice(0, 4), 16) % 360
  const h2 = (h1 + 40 + (parseInt(hex.slice(4, 8), 16) % 80)) % 360
  return [
    `oklch(0.65 0.15 ${h1})`,
    `oklch(0.50 0.12 ${h2})`,
  ]
}

type AvatarProps = {
  address: string
  size?: 'sm' | 'md'
  className?: string
}

export function Avatar({ address, size = 'md', className }: AvatarProps) {
  const [c1, c2] = addressToColors(address)
  const px = size === 'sm' ? 28 : 36

  return (
    <div
      className={cn('rounded-full shrink-0', className)}
      style={{
        width: px,
        height: px,
        background: `linear-gradient(135deg, ${c1}, ${c2})`,
      }}
    />
  )
}
