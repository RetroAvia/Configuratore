import type { ComponentType } from 'react'
import {
  Ban,
  BatteryCharging,
  Box,
  CheckCircle2,
  Cpu,
  Gamepad2,
  Gift,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Mail,
  Monitor,
  Moon,
  Music,
  Paintbrush,
  Palette,
  Package,
  Printer,
  Scissors,
  Search,
  Shield,
  Sparkles,
  Tag,
  Target,
  Volume2,
  Watch,
  Wrench,
  Zap,
} from 'lucide-react'

const ICON_BY_TOKEN: Record<string, ComponentType<{ className?: string; strokeWidth?: number }>> = {
  '⌚': Watch,
  '🎮': Gamepad2,
  '🕹️': Cpu,
  '🎨': Palette,
  '🖼️': ImageIcon,
  '📩': Mail,
  '📦': Package,
  '🖨️': Printer,
  '✂️': Scissors,
  '🎁': Gift,
  '🛠️': Wrench,
  '🛡️': Shield,
  '🏷️': Tag,
  '🎯': Target,
  '✨': Sparkles,
  '🔊': Volume2,
  '🎵': Music,
  '📺': Monitor,
  '💡': Lightbulb,
  '🌙': Moon,
  '🔍': Search,
  '🚫': Ban,
  '🔷': Box,
  '✅': CheckCircle2,
  '🖌️': Paintbrush,
  '🔋': BatteryCharging,
  '⚡': Zap,
}

export function DataIcon({
  icon,
  className = 'h-4 w-4',
  strokeWidth = 1.75,
}: {
  icon?: string
  className?: string
  strokeWidth?: number
}) {
  const IconComponent = (icon ? ICON_BY_TOKEN[icon] : undefined) ?? Layers
  return <IconComponent className={className} strokeWidth={strokeWidth} aria-hidden="true" />
}
