import { ArrowsLeftRight } from '@phosphor-icons/react/dist/ssr/ArrowsLeftRight'
import { Barcode } from '@phosphor-icons/react/dist/ssr/Barcode'
import { Bell } from '@phosphor-icons/react/dist/ssr/Bell'
import { ChatCircle } from '@phosphor-icons/react/dist/ssr/ChatCircle'
import { CheckSquare } from '@phosphor-icons/react/dist/ssr/CheckSquare'
import { ClipboardText } from '@phosphor-icons/react/dist/ssr/ClipboardText'
import { Clock } from '@phosphor-icons/react/dist/ssr/Clock'
import { Copy } from '@phosphor-icons/react/dist/ssr/Copy'
import { DeviceMobile } from '@phosphor-icons/react/dist/ssr/DeviceMobile'
import { Drop } from '@phosphor-icons/react/dist/ssr/Drop'
import { Files } from '@phosphor-icons/react/dist/ssr/Files'
import { Flask } from '@phosphor-icons/react/dist/ssr/Flask'
import { GitBranch } from '@phosphor-icons/react/dist/ssr/GitBranch'
import { ListChecks } from '@phosphor-icons/react/dist/ssr/ListChecks'
import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass'
import { MapPin } from '@phosphor-icons/react/dist/ssr/MapPin'
import { Package } from '@phosphor-icons/react/dist/ssr/Package'
import { QrCode } from '@phosphor-icons/react/dist/ssr/QrCode'
import { RoadHorizon } from '@phosphor-icons/react/dist/ssr/RoadHorizon'
import { SealCheck } from '@phosphor-icons/react/dist/ssr/SealCheck'
import { ShieldCheck } from '@phosphor-icons/react/dist/ssr/ShieldCheck'
import { Truck } from '@phosphor-icons/react/dist/ssr/Truck'
import { Users } from '@phosphor-icons/react/dist/ssr/Users'
import { WifiSlash } from '@phosphor-icons/react/dist/ssr/WifiSlash'

const ICONS = {
  'arrows-left-right': ArrowsLeftRight,
  barcode: Barcode,
  bell: Bell,
  'chat-circle': ChatCircle,
  'check-square': CheckSquare,
  clipboard: ClipboardText,
  clock: Clock,
  copy: Copy,
  'device-mobile': DeviceMobile,
  drop: Drop,
  'file-check': SealCheck,
  files: Files,
  flask: Flask,
  'git-branch': GitBranch,
  'list-checks': ListChecks,
  'magnifying-glass': MagnifyingGlass,
  'map-pin': MapPin,
  package: Package,
  'qr-code': QrCode,
  'road-horizon': RoadHorizon,
  'shield-check': ShieldCheck,
  truck: Truck,
  users: Users,
  'wifi-slash': WifiSlash,
}

export function CaseIcon({ name, className = 'case-vis-icon' }) {
  const Icon = ICONS[name]
  if (!Icon) return null
  return <Icon className={className} aria-hidden="true" weight="regular" />
}
