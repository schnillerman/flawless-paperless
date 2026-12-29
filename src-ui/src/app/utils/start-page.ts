import { inject } from '@angular/core'
import { SETTINGS_KEYS, StartPage } from '../data/ui-settings'
import {
  PermissionAction,
  PermissionsService,
  PermissionType,
} from '../services/permissions.service'
import { SettingsService } from '../services/settings.service'

// Target of the empty path. Settings and permissions are loaded by the app
// initializer, i.e. before the first navigation.
export function startPageRedirect(): string {
  const settings = inject(SettingsService)
  const permissions = inject(PermissionsService)
  return settings.get(SETTINGS_KEYS.START_PAGE) === StartPage.Documents &&
    permissions.currentUserCan(PermissionAction.View, PermissionType.Document)
    ? StartPage.Documents
    : StartPage.Dashboard
}
