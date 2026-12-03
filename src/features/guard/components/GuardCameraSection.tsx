import { Camera, CameraOff, ShieldAlert } from 'lucide-react'
import { useGuardStore } from '@/stores'
import type { CameraPermissionState } from '@/types'
import { GuardSwitch } from './GuardSection'

const permissionLabel: Record<CameraPermissionState, string> = {
  granted: '已授权',
  denied: '已拒绝',
  prompt: '尚未授权',
  unknown: '状态未知',
  unsupported: '浏览器不支持',
}

/** 摄像头辅助：只做权限管理，默认关闭，必须用户主动开启。 */
export function GuardCameraSection() {
  const enabled = useGuardStore((state) => state.enabled)
  const cameraPreference = useGuardStore((state) => state.cameraPreference)
  const cameraPermission = useGuardStore((state) => state.cameraPermission)
  const cameraMessage = useGuardStore((state) => state.cameraMessage)
  const enableCamera = useGuardStore((state) => state.enableCamera)
  const disableCamera = useGuardStore((state) => state.disableCamera)
  const refreshCameraPermission = useGuardStore((state) => state.refreshCameraPermission)

  // 只有浏览器真实授权、且用户保持开启意愿时，才认为摄像头辅助处于启用状态。
  const active = cameraPreference && cameraPermission === 'granted'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs text-muted">
          {active ? (
            <Camera className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          ) : (
            <CameraOff className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
          )}
          授权状态：{permissionLabel[cameraPermission]}
        </span>
        {active && (
          <span className="inline-flex items-center gap-2 rounded-full bg-sage px-3 py-1.5 text-xs text-accent-deep">
            摄像头辅助已开启
          </span>
        )}
      </div>

      <p className="border-l-2 border-accent/60 pl-3 text-xs leading-5 text-muted">
        摄像头辅助功能默认关闭。只有在你主动开启并授权后才会使用摄像头。当前版本不会上传或保存原始摄像头画面。
      </p>

      {/* 规格要求的摄像头辅助开关：只有用户主动打开才会请求权限。 */}
      <div className="border-y border-line">
        <GuardSwitch
          label="摄像头辅助"
          description="开启后会立即请求浏览器摄像头授权。拒绝授权不会影响监督官的其他功能。"
          checked={active}
          onChange={(checked) => void (checked ? enableCamera() : disableCamera())}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {active ? (
          <button
            type="button"
            onClick={() => void disableCamera()}
            className="inline-flex min-h-[44px] items-center rounded-full border border-line px-5 text-sm text-ink transition-colors hover:border-accent hover:bg-sage press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            关闭摄像头辅助
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void enableCamera()}
            className="inline-flex min-h-[44px] items-center rounded-full bg-accent px-5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            开启摄像头辅助
          </button>
        )}
        <button
          type="button"
          onClick={() => void refreshCameraPermission()}
          className="inline-flex min-h-[44px] items-center rounded-full border border-line px-5 text-sm text-ink transition-colors hover:border-accent hover:bg-sage press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          重新检查权限
        </button>
      </div>
      {!enabled && (
        <p className="text-xs leading-5 text-muted">监督官总开关关闭时，摄像头辅助会一并释放。</p>
      )}

      {cameraPermission === 'denied' && (
        <p className="flex items-start gap-2 text-xs leading-5 text-ink">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
          {cameraMessage || '摄像头授权被拒绝。可在浏览器地址栏的权限设置中重新允许，其余监督功能不受影响。'}
        </p>
      )}

      {cameraMessage && cameraPermission !== 'denied' && (
        <p className="text-xs leading-5 text-muted">{cameraMessage}</p>
      )}
    </div>
  )
}
