import { HiddenTagsBadgeComponent } from 'src/app/components/common/hidden-tags-badge/hidden-tags-badge.component'
import { AsyncPipe, NgClass } from '@angular/common'
import {
  afterEveryRender,
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  QueryList,
  signal,
  ViewChild,
  ViewChildren,
} from '@angular/core'
import { FormsModule, ReactiveFormsModule } from '@angular/forms'
import {
  ActivatedRoute,
  convertToParamMap,
  Router,
  RouterModule,
} from '@angular/router'
import {
  NgbDropdownModule,
  NgbModal,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap'
import { TourNgBootstrap } from 'ngx-ui-tour-ng-bootstrap'
import { filter, first, map, Subject, switchMap, takeUntil } from 'rxjs'
import { BootstrapIconComponent } from 'src/app/components/common/bootstrap-icon/bootstrap-icon.component'
import {
  DEFAULT_DISPLAY_FIELDS,
  DisplayField,
  DisplayMode,
  Document,
} from 'src/app/data/document'
import { FilterRule } from 'src/app/data/filter-rule'
import { FILTER_FULLTEXT_MORELIKE } from 'src/app/data/filter-rule-type'
import { SavedView } from 'src/app/data/saved-view'
import { SETTINGS_KEYS } from 'src/app/data/ui-settings'
import { IfPermissionsDirective } from 'src/app/directives/if-permissions.directive'
import {
  SortableDirective,
  SortEvent,
} from 'src/app/directives/sortable.directive'
import { DisplayTagsPipe } from 'src/app/pipes/display-tags.pipe'
import { CorrespondentNamePipe } from 'src/app/pipes/correspondent-name.pipe'
import { CustomDatePipe } from 'src/app/pipes/custom-date.pipe'
import { DocumentTitlePipe } from 'src/app/pipes/document-title.pipe'
import { DocumentTypeNamePipe } from 'src/app/pipes/document-type-name.pipe'
import { StoragePathNamePipe } from 'src/app/pipes/storage-path-name.pipe'
import { UsernamePipe } from 'src/app/pipes/username.pipe'
import { DocumentListViewService } from 'src/app/services/document-list-view.service'
import { HotKeyService } from 'src/app/services/hot-key.service'
import { OpenDocumentsService } from 'src/app/services/open-documents.service'
import {
  PermissionAction,
  PermissionsService,
} from 'src/app/services/permissions.service'
import { SavedViewService } from 'src/app/services/rest/saved-view.service'
import { SettingsService } from 'src/app/services/settings.service'
import { ToastService } from 'src/app/services/toast.service'
import { WebsocketStatusService } from 'src/app/services/websocket-status.service'
import {
  filterRulesDiffer,
  isFullTextFilterRule,
} from 'src/app/utils/filter-rules'
import { ClearableBadgeComponent } from '../common/clearable-badge/clearable-badge.component'
import { CustomFieldDisplayComponent } from '../common/custom-field-display/custom-field-display.component'
import { PageHeaderComponent } from '../common/page-header/page-header.component'
import { PreviewPopupComponent } from '../common/preview-popup/preview-popup.component'
import { TagComponent } from '../common/tag/tag.component'
import { ComponentWithPermissions } from '../with-permissions/with-permissions.component'
import { BulkEditorComponent } from './bulk-editor/bulk-editor.component'
import { DocumentCardLargeComponent } from './document-card-large/document-card-large.component'
import { DocumentCardSmallComponent } from './document-card-small/document-card-small.component'
import { FilterEditorComponent } from './filter-editor/filter-editor.component'
import { SaveViewConfigDialogComponent } from './save-view-config-dialog/save-view-config-dialog.component'

// Height of the navbar once the page is scrolled
const NAVBAR_HEIGHT = 64
// Largest share of the viewport height that navbar and full panel may take
const MAX_HEADER_SHARE = 1 / 3
// Phones in portrait always collapse, their header can stay just below the share
const PHONE_MAX_WIDTH = 580
// Extra offset so that no edge of the collapsed filters shows below the navbar
const COLLAPSE_MARGIN = 8
// Space above the buttons of the page header while they are pinned
const TOOLBAR_PADDING = 8

@Component({
  selector: 'pngx-document-list',
  templateUrl: './document-list.component.html',
  styleUrls: ['./document-list.component.scss'],
  imports: [
    ClearableBadgeComponent,
    CustomFieldDisplayComponent,
    PageHeaderComponent,
    BulkEditorComponent,
    FilterEditorComponent,
    DocumentCardSmallComponent,
    DocumentCardLargeComponent,
    PreviewPopupComponent,
    TagComponent,
    CustomDatePipe,
    DocumentTitlePipe,
    IfPermissionsDirective,
    SortableDirective,
    UsernamePipe,
    CorrespondentNamePipe,
    DocumentTypeNamePipe,
    StoragePathNamePipe,
    BootstrapIconComponent,
    AsyncPipe,
    DisplayTagsPipe,
    HiddenTagsBadgeComponent,
    FormsModule,
    ReactiveFormsModule,
    NgbDropdownModule,
    NgbPaginationModule,
    NgClass,
    RouterModule,
    TourNgBootstrap,
  ],
})
export class DocumentListComponent
  extends ComponentWithPermissions
  implements OnInit, AfterViewInit, OnDestroy
{
  list = inject(DocumentListViewService)
  savedViewService = inject(SavedViewService)
  route = inject(ActivatedRoute)
  private router = inject(Router)
  private toastService = inject(ToastService)
  private modalService = inject(NgbModal)
  private websocketStatusService = inject(WebsocketStatusService)
  openDocumentsService = inject(OpenDocumentsService)
  settingsService = inject(SettingsService)
  private hotKeyService = inject(HotKeyService)
  permissionService = inject(PermissionsService)
  private readonly notesEnabledSetting =
    this.settingsService.getSignal<boolean>(SETTINGS_KEYS.NOTES_ENABLED)

  DisplayField = DisplayField
  DisplayMode = DisplayMode

  @ViewChild('filterEditor')
  private filterEditor: FilterEditorComponent

  @ViewChildren(SortableDirective) headers: QueryList<SortableDirective>

  @ViewChild('pageHeader', { read: ElementRef })
  private pageHeader: ElementRef<HTMLElement>

  @ViewChild('panelAnchor')
  private panelAnchor: ElementRef<HTMLElement>

  @ViewChild('stickyPanel')
  private stickyPanel: ElementRef<HTMLElement>

  // Height that collapses on scroll, 0 if the screen is large enough
  readonly collapsibleHeight = signal(0)
  readonly filtersExpanded = signal(false)
  readonly scrolledPast = signal(false)
  // Heights of the page header above and from its buttons on
  readonly titleHeight = signal(0)
  readonly toolbarHeight = signal(0)
  private resizeObserver: ResizeObserver
  private lastScrollY = 0
  private touching = false
  private collapsePending = false

  get activeDisplayFields(): DisplayField[] {
    return this.list.displayFields
  }

  set activeDisplayFields(fields: DisplayField[]) {
    this.list.displayFields = fields
    this.updateDisplayCustomFields()
  }
  activeDisplayCustomFields: Set<string> = new Set()

  public updateDisplayCustomFields() {
    this.activeDisplayCustomFields = new Set(
      Array.from(this.activeDisplayFields).filter(
        (field) =>
          typeof field === 'string' &&
          field.startsWith(DisplayField.CUSTOM_FIELD)
      )
    )
  }

  readonly unmodifiedFilterRules = signal<FilterRule[]>([])
  private unmodifiedSavedView: SavedView
  private activeSavedView: SavedView | null = null

  private unsubscribeNotifier: Subject<any> = new Subject()

  get savedViewIsModified(): boolean {
    if (
      !this.list.activeSavedViewId ||
      !this.unmodifiedSavedView ||
      !this.activeSavedViewCanChange
    ) {
      return false
    } else {
      return (
        this.unmodifiedSavedView.sort_field !== this.list.sortField ||
        this.unmodifiedSavedView.sort_reverse !== this.list.sortReverse ||
        (this.unmodifiedSavedView.page_size &&
          this.unmodifiedSavedView.page_size !== this.list.pageSize) ||
        (this.unmodifiedSavedView.display_mode &&
          this.unmodifiedSavedView.display_mode !== this.list.displayMode) ||
        // if the saved view has no display mode, we assume it's small cards
        (!this.unmodifiedSavedView.display_mode &&
          this.list.displayMode !== DisplayMode.SMALL_CARDS) ||
        (this.unmodifiedSavedView.display_fields &&
          this.unmodifiedSavedView.display_fields.join(',') !==
            this.activeDisplayFields.join(',')) ||
        (!this.unmodifiedSavedView.display_fields &&
          this.activeDisplayFields.join(',') !==
            DEFAULT_DISPLAY_FIELDS.filter((f) => f.id !== DisplayField.ADDED)
              .map((f) => f.id)
              .join(',')) ||
        filterRulesDiffer(
          this.unmodifiedSavedView.filter_rules,
          this.list.filterRules
        )
      )
    }
  }

  get activeSavedViewCanChange(): boolean {
    if (!this.activeSavedView) {
      return false
    }
    return this.permissionService.currentUserHasObjectPermissions(
      PermissionAction.Change,
      this.activeSavedView
    )
  }

  get isFiltered() {
    return !!this.filterEditor?.rulesModified
  }

  getTitle() {
    let title = this.list.activeSavedViewTitle
    if (title && this.savedViewIsModified) {
      title += '*'
    } else if (!title) {
      title = $localize`Documents`
    }
    return title
  }

  getSortFields() {
    return isFullTextFilterRule(this.list.filterRules)
      ? this.list.sortFieldsFullText
      : this.list.sortFields
  }

  set listSortReverse(reverse: boolean) {
    this.list.sortReverse = reverse
  }

  get listSortReverse(): boolean {
    return this.list.sortReverse
  }

  onSort(event: SortEvent) {
    this.list.setSort(event.column, event.reverse)
  }

  onFilterRulesChange(filterRules: FilterRule[]) {
    this.list.setFilterRules(filterRules)
  }

  onFilterRulesReset(filterRules: FilterRule[]) {
    this.list.setFilterRules(filterRules, true)
  }

  get isBulkEditing(): boolean {
    return this.list.hasSelection
  }

  toggleDisplayField(field: DisplayField) {
    if (this.activeDisplayFields.includes(field)) {
      this.activeDisplayFields = this.activeDisplayFields.filter(
        (f) => f !== field
      )
    } else {
      this.activeDisplayFields = [...this.activeDisplayFields, field]
    }
    this.updateDisplayCustomFields()
  }

  public getDisplayCustomFieldTitle(field: string) {
    return this.settingsService.allDisplayFields().find((f) => f.id === field)
      ?.name
  }

  ngOnInit(): void {
    this.websocketStatusService
      .onDocumentConsumptionFinished()
      .pipe(takeUntil(this.unsubscribeNotifier))
      .subscribe(() => {
        this.list.reload()
      })

    this.websocketStatusService
      .onDocumentDeleted()
      .pipe(takeUntil(this.unsubscribeNotifier))
      .subscribe(() => {
        this.list.reload()
      })

    this.route.paramMap
      .pipe(
        filter((params) => params.has('id')), // only on saved view e.g. /view/id
        switchMap((params) => {
          return this.savedViewService
            .getCached(+params.get('id'))
            .pipe(map((view) => ({ view })))
        })
      )
      .pipe(takeUntil(this.unsubscribeNotifier))
      .subscribe(({ view }) => {
        if (!view) {
          this.activeSavedView = null
          this.router.navigate(['404'], {
            replaceUrl: true,
          })
          return
        }
        this.activeSavedView = view
        this.unmodifiedSavedView = view
        this.list.activateSavedViewWithQueryParams(
          view,
          convertToParamMap(this.route.snapshot.queryParams)
        )
        this.list.reload(() => {
          this.savedViewService.setDocumentCount(view, this.list.collectionSize)
        })
        this.updateDisplayCustomFields()
        this.unmodifiedFilterRules.set(view.filter_rules)
      })

    this.route.queryParamMap
      .pipe(
        filter(() => !this.route.snapshot.paramMap.has('id')), // only when not on /view/id
        takeUntil(this.unsubscribeNotifier)
      )
      .subscribe((queryParams) => {
        this.updateDisplayCustomFields()
        if (queryParams.has('view')) {
          // loading a saved view on /documents
          this.loadViewConfig(parseInt(queryParams.get('view')))
        } else {
          this.activeSavedView = null
          this.list.activateSavedView(null)
          this.list.loadFromQueryParams(queryParams)
          this.unmodifiedFilterRules.set([])
        }
      })

    this.hotKeyService
      .addShortcut({
        keys: 'escape',
        description: $localize`Reset filters / selection`,
      })
      .pipe(takeUntil(this.unsubscribeNotifier))
      .subscribe(() => {
        if (this.list.hasSelection) {
          this.list.selectNone()
        } else if (this.isFiltered) {
          this.resetFilters()
        }
      })

    this.hotKeyService
      .addShortcut({ keys: 'a', description: $localize`Select all` })
      .pipe(takeUntil(this.unsubscribeNotifier))
      .subscribe(() => {
        this.list.selectAll()
      })

    this.hotKeyService
      .addShortcut({ keys: 'p', description: $localize`Select page` })
      .pipe(takeUntil(this.unsubscribeNotifier))
      .subscribe(() => {
        this.list.selectPage()
      })

    this.hotKeyService
      .addShortcut({
        keys: 'o',
        description: $localize`Open first [selected] document`,
      })
      .pipe(takeUntil(this.unsubscribeNotifier))
      .subscribe(() => {
        if (this.list.documents.length > 0) {
          if (this.list.hasSelection) {
            this.openDocumentDetail(Array.from(this.list.selected)[0])
          } else {
            this.openDocumentDetail(this.list.documents[0])
          }
        }
      })

    this.hotKeyService
      .addShortcut({
        keys: 'control.arrowleft',
        description: $localize`Previous page`,
      })
      .pipe(takeUntil(this.unsubscribeNotifier))
      .subscribe(() => {
        if (this.list.currentPage > 1) {
          this.list.currentPage--
        }
      })

    this.hotKeyService
      .addShortcut({
        keys: 'control.arrowright',
        description: $localize`Next page`,
      })
      .pipe(takeUntil(this.unsubscribeNotifier))
      .subscribe(() => {
        if (this.list.currentPage < this.list.getLastPage()) {
          this.list.currentPage++
        }
      })
  }

  constructor() {
    super()
    afterEveryRender(() => this.updateCollapsibleHeight())
  }

  ngAfterViewInit(): void {
    // Also catches size changes without a render, e.g. loaded thumbnails
    this.resizeObserver = new ResizeObserver(() =>
      this.updateCollapsibleHeight()
    )
    this.resizeObserver.observe(document.body)
    this.resizeObserver.observe(this.stickyPanel.nativeElement)
  }

  // Collapse only if navbar and full panel take too much of the viewport height
  @HostListener('window:resize')
  updateCollapsibleHeight(): void {
    this.updateToolbarHeight()

    // The filters are hidden while bulk editing, keep the previous value
    if (this.isBulkEditing) return

    const panel = this.stickyPanel?.nativeElement
    if (!panel?.offsetHeight) return

    // Without the handle, which only exists while collapsible
    const handle = panel.querySelector<HTMLElement>('#toggleFilters')
    const header =
      NAVBAR_HEIGHT + panel.offsetHeight - (handle?.offsetHeight ?? 0)
    const filters = panel.querySelector<HTMLElement>('pngx-filter-editor')
    const collapsible =
      window.innerWidth < PHONE_MAX_WIDTH ||
      header > document.documentElement.clientHeight * MAX_HEADER_SHARE
    // The search field is focused when the page opens, which would keep the
    // filters expanded
    if (
      collapsible &&
      !this.collapsibleHeight() &&
      filters.contains(document.activeElement)
    ) {
      ;(document.activeElement as HTMLElement).blur()
    }
    this.collapsibleHeight.set(
      collapsible
        ? filters.offsetTop + filters.offsetHeight + COLLAPSE_MARGIN
        : 0
    )
    // Tells the app frame to leave the search row hidden while scrolled
    document.documentElement.classList.toggle(
      'pngx-panel-collapsible',
      collapsible
    )
    this.updateScrolledPast()
  }

  private updateToolbarHeight(): void {
    const header = this.pageHeader?.nativeElement
    const toolbar = header?.querySelector('.btn-toolbar')
    if (!toolbar) return

    const { top, bottom } = header.getBoundingClientRect()
    const height =
      bottom - toolbar.getBoundingClientRect().top + TOOLBAR_PADDING
    this.toolbarHeight.set(height)
    this.titleHeight.set(Math.max(bottom - top - height, 0))
  }

  private updateScrolledPast(): void {
    const anchor = this.panelAnchor?.nativeElement
    // Once expanded, keep the pinned elements until they are back in place
    const limit = this.filtersExpanded()
      ? NAVBAR_HEIGHT + this.toolbarHeight()
      : NAVBAR_HEIGHT - this.collapsibleHeight() / 2
    const scrolledPast =
      !!this.collapsibleHeight() && anchor.getBoundingClientRect().top < limit
    this.scrolledPast.set(scrolledPast)
  }

  private get filtersInUse(): boolean {
    const filters =
      this.stickyPanel.nativeElement.querySelector('pngx-filter-editor')
    return (
      filters.contains(document.activeElement) ||
      !!filters.querySelector('.dropdown-menu.show')
    )
  }

  // Once opened, the panel stays open until the handle closes it
  @HostListener('window:scroll')
  onWindowScroll(): void {
    const leftTop = this.lastScrollY <= 0 && window.scrollY > 0
    this.lastScrollY = window.scrollY
    this.collapsePending ||= leftTop
    // A finger on the screen would cancel the scrolling, wait until it is lifted
    if (!this.touching) this.scrollToCollapsed()
    this.updateScrolledPast()
  }

  @HostListener('window:touchstart')
  onTouchStart(): void {
    this.touching = true
  }

  @HostListener('window:touchend')
  @HostListener('window:touchcancel')
  onTouchEnd(): void {
    this.touching = false
    this.scrollToCollapsed()
  }

  // The first scroll down from the top moves on to the collapsed state, so that
  // view buttons, search and filters leave together and the handle appears
  private scrollToCollapsed(): void {
    if (!this.collapsePending) return
    this.collapsePending = false
    const anchor = this.panelAnchor?.nativeElement
    if (
      !anchor ||
      !this.collapsibleHeight() ||
      this.filtersExpanded() ||
      this.isBulkEditing ||
      this.filtersInUse ||
      this.pageHeader.nativeElement.querySelector('.dropdown-menu.show')
    )
      return
    const top =
      window.scrollY +
      anchor.getBoundingClientRect().top -
      NAVBAR_HEIGHT +
      this.collapsibleHeight()
    if (window.scrollY > 0 && window.scrollY < top) {
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  toggleFilters(): void {
    if (this.filtersExpanded() || this.filtersInUse) {
      // A focused field would keep the filters expanded
      ;(document.activeElement as HTMLElement)?.blur()
      this.filtersExpanded.set(false)
    } else {
      this.filtersExpanded.set(true)
    }
  }

  ngOnDestroy() {
    this.resizeObserver?.disconnect()
    document.documentElement.classList.remove('pngx-panel-collapsible')
    this.list.cancelPending()
    this.unsubscribeNotifier.next(this)
    this.unsubscribeNotifier.complete()
  }

  saveViewConfig() {
    if (this.list.activeSavedViewId != null && this.activeSavedViewCanChange) {
      let savedView: SavedView = {
        id: this.list.activeSavedViewId,
        filter_rules: this.list.filterRules,
        sort_field: this.list.sortField,
        sort_reverse: this.list.sortReverse,
        display_mode: this.list.displayMode,
        display_fields: this.activeDisplayFields,
      }
      const title = this.list.activeSavedViewTitle
      this.savedViewService
        .patch(savedView)
        .pipe(first())
        .subscribe({
          next: (view) => {
            this.activeSavedView = view
            this.unmodifiedSavedView = view
            this.toastService.showSuccess(
              $localize`View "${view.name ?? title}" saved successfully.`
            )
            this.unmodifiedFilterRules.set(this.list.filterRules)
          },
          error: (err) => {
            this.toastService.showError(
              $localize`Failed to save view "${title}".`,
              err
            )
          },
        })
    }
  }

  loadViewConfig(viewID: number) {
    this.savedViewService
      .getCached(viewID)
      .pipe(first())
      .subscribe((view) => {
        if (!view) {
          this.activeSavedView = null
          return
        }
        this.activeSavedView = view
        this.unmodifiedSavedView = view
        this.list.activateSavedView(view)
        this.list.reload(() => {
          this.savedViewService.setDocumentCount(view, this.list.collectionSize)
        })
      })
  }

  saveViewConfigAs() {
    let modal = this.modalService.open(SaveViewConfigDialogComponent, {
      backdrop: 'static',
    })
    modal.componentInstance.setDefaultName(
      this.filterEditor.generateFilterName()
    )
    modal.componentInstance.saveClicked.pipe(first()).subscribe((formValue) => {
      modal.componentInstance.buttonsEnabled.set(false)
      let savedView: SavedView = {
        name: formValue.name,
        icon: formValue.icon,
        filter_rules: this.list.filterRules,
        sort_reverse: this.list.sortReverse,
        sort_field: this.list.sortField,
        display_mode: this.list.displayMode,
        display_fields: this.activeDisplayFields,
      }
      const permissions = formValue.permissions_form
      if (permissions) {
        if (permissions.owner !== null && permissions.owner !== undefined) {
          savedView.owner = permissions.owner
        }
        if (permissions.set_permissions) {
          savedView['set_permissions'] = permissions.set_permissions
        }
      }

      this.savedViewService
        .create(savedView)
        .pipe(first())
        .subscribe({
          next: (createdView) => {
            this.saveCreatedViewVisibility(
              createdView,
              formValue.showOnDashboard,
              formValue.showInSideBar
            )
              .pipe(first())
              .subscribe({
                next: () => {
                  modal.close()
                  this.toastService.showSuccess(
                    $localize`View "${savedView.name}" created successfully.`
                  )
                },
                error: (error) => {
                  modal.close()
                  this.toastService.showError(
                    $localize`View "${savedView.name}" created successfully, but could not update visibility settings.`,
                    error
                  )
                },
              })
          },
          error: (httpError) => {
            let error = httpError.error
            if (error.filter_rules) {
              error.filter_rules = error.filter_rules.map((r) => r.value)
            }
            modal.componentInstance.error.set(error)
            modal.componentInstance.buttonsEnabled.set(true)
          },
        })
    })
  }

  private saveCreatedViewVisibility(
    createdView: SavedView,
    showOnDashboard: boolean,
    showInSideBar: boolean
  ) {
    const dashboardViewIds = this.savedViewService.dashboardViews.map(
      (v) => v.id
    )
    const sidebarViewIds = this.savedViewService.sidebarViews.map((v) => v.id)
    if (showOnDashboard) {
      dashboardViewIds.push(createdView.id)
    }
    if (showInSideBar) {
      sidebarViewIds.push(createdView.id)
    }

    return this.settingsService.updateSavedViewsVisibility(
      dashboardViewIds,
      sidebarViewIds
    )
  }

  openDocumentDetail(document: Document | number) {
    this.router.navigate([
      'documents',
      typeof document === 'number' ? document : document.id,
    ])
  }

  toggleSelected(document: Document, event: MouseEvent): void {
    if (!event.shiftKey) this.list.toggleSelected(document)
    else this.list.selectRangeTo(document)
  }

  clickTag(tagID: number) {
    this.list.selectNone()
    this.filterEditor.toggleTag(tagID)
  }

  clickCorrespondent(correspondentID: number) {
    this.list.selectNone()
    this.filterEditor.toggleCorrespondent(correspondentID)
  }

  clickDocumentType(documentTypeID: number) {
    this.list.selectNone()
    this.filterEditor.toggleDocumentType(documentTypeID)
  }

  clickStoragePath(storagePathID: number) {
    this.list.selectNone()
    this.filterEditor.toggleStoragePath(storagePathID)
  }

  clickMoreLike(documentID: number) {
    this.list.quickFilter([
      { rule_type: FILTER_FULLTEXT_MORELIKE, value: documentID.toString() },
    ])
  }

  get notesEnabled(): boolean {
    return this.notesEnabledSetting()
  }

  resetFilters() {
    this.filterEditor.resetSelected()
  }
}
