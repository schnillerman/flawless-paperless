import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { SETTINGS_KEYS, StartPage } from '../data/ui-settings'
import { PermissionsService } from '../services/permissions.service'
import { SettingsService } from '../services/settings.service'
import { startPageRedirect } from './start-page'

describe('startPageRedirect', () => {
  let settingsService: SettingsService
  let permissionsService: PermissionsService

  const redirect = () => TestBed.runInInjectionContext(startPageRedirect)

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    })
    settingsService = TestBed.inject(SettingsService)
    permissionsService = TestBed.inject(PermissionsService)
  })

  it('should default to the dashboard', () => {
    jest.spyOn(permissionsService, 'currentUserCan').mockReturnValue(true)
    expect(redirect()).toEqual('dashboard')
  })

  it('should open the documents page if set', () => {
    jest.spyOn(permissionsService, 'currentUserCan').mockReturnValue(true)
    settingsService.set(SETTINGS_KEYS.START_PAGE, StartPage.Documents)
    expect(redirect()).toEqual('documents')
  })

  it('should fall back to the dashboard without document permissions', () => {
    jest.spyOn(permissionsService, 'currentUserCan').mockReturnValue(false)
    settingsService.set(SETTINGS_KEYS.START_PAGE, StartPage.Documents)
    expect(redirect()).toEqual('dashboard')
  })
})
