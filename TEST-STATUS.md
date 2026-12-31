# Test status

One entry per change of this fork: where to check it, the behavior before and the expected result. A ticked box means
the change was tested by hand.

- [x] **Filtered document count and "Reset filters" stay visible (#3)**
  - Where: Documents page, set a filter (for example a tag), then scroll down. Also check with a narrow window or a phone.
  - Before: "N documents (filtered)" and "Reset filters" scrolled away with the documents.
  - Expected: Both stay below the filter bar while only the list scrolls; "Reset filters" resets the filter.

- [x] **Document count without a filter stays visible (#4)**
  - Where: Documents page without any filter, scroll down. Also check with a narrow window or a phone.
  - Before: "N documents" scrolled away with the documents.
  - Expected: It stays below the filter bar while only the list scrolls.

- [x] **Selection count and "Clear selection" stay visible (#5)**
  - Where: Documents page, select one or more documents, scroll down.
  - Before: "Selected n of N documents" and "Clear selection" scrolled away while the bulk edit bar stayed.
  - Expected: Both stay below the bulk edit bar; "Clear selection" clears the selection.

- [x] **Page numbers stay visible (#6)**
  - Where: Documents page with more than one page of results, scroll down and click a page number. Repeat with a narrow window or a phone.
  - Before: The page numbers above the list scrolled away with the documents.
  - Expected: They stay below the filter or bulk edit bar, on narrow screens on their own line under the count, and switch pages from any scroll position.

- [x] **Document count and page numbers only once (#7)**
  - Where: Documents page with more than 15 documents on one page, scroll to the end of the list.
  - Before: The count and the page numbers were repeated below the last document.
  - Expected: There is no second row at the end; the row below the filter bar is still visible there.
- [x] **Start page setting (#1)**
  - Where: Settings, General, Appearance, "Start page": choose "Documents", save, then open the root address of the application (without "/dashboard").
  - Before: The application always opened the dashboard.
  - Expected: It opens the Documents page. With "Dashboard" (the default) it opens the dashboard; the sidebar links are unchanged.

- [x] **Fork version in the sidebar (#20)**
  - Where: any page, bottom of the sidebar.
  - Before: Only the upstream version was shown.
  - Expected: "Paperless-ngx v3.6.3 #flawless.1.0." followed by the commit of the build.

- [x] **Menu button without a large outline (#22)**
  - Where: phone (narrow window), tap the menu button at the top left.
  - Before: A large light outline box stayed around the menu button and overlapped the logo.
  - Expected: No box after tapping; the button is as wide as its icon. With the keyboard the focus outline still shows.

- [x] **No gap of empty groups in the side menu (#23)**
  - Where: side menu, without saved views in the sidebar and without open documents.
  - Before: A large gap between "Documents" and "Manage".
  - Expected: The gap is gone; with a saved view or an open document its group and heading appear.

- [x] **"Reset" button of the theme color stays on screen (#24)**
  - Where: Settings, General, Appearance, "Theme Color", on a phone with a German interface.
  - Before: The button ran past the right edge and wrapped.
  - Expected: The button is on one line, completely on screen, next to the color field.

- [x] **Search and filters collapse on small screens (#25)**
  - Where: Documents page on a phone with large or small cards, scroll down, then tap the short chevron centered below the page numbers. With the filters shown, scroll up and watch the area below the top bar. Open a filter dropdown and type a search, then open "Show", "Sort" and the saved views above the search. Repeat in landscape and on a laptop.
  - Before: Search and filters stayed on screen, and left little room for documents.
  - Expected: Search and filters scroll away; count, "Reset filters" and page numbers stay. The chevron (pointing down, then up) shows them again without scrolling up, together with the button row above (select, show, view mode, sort, saved views), and hides them; once opened they stay until the chevron is tapped again. It applies where the top bar and the full panel take more than a third of the screen height (phones, also in landscape); other screens look as before, without the chevron. The chevron is centered and about as wide as two header buttons; the title "Documents" never shows through below the top bar while its search row comes back.

- [x] **The logo opens the chosen start page (#1)**
  - Where: Settings, General, Appearance, "Start page": "Documents"; then tap the logo in the top bar.
  - Before: The logo always opened the dashboard.
  - Expected: It opens the Documents page; with "Dashboard" it opens the dashboard. The menu entry "Dashboard" is unchanged.
- [x] **Menu button shows whether the menu is open (#38)**
- [x] **The filters always collapse on phones (#25)**
  - Where: Documents page on a phone in portrait, without any filter, scroll down, then tap the chevron.
  - Before: On some phones nothing collapsed, there was no chevron and the button row could not be brought back.
  - Expected: Search and filters scroll away, the chevron appears and brings them back with the button row.
- [x] **The panel collapses as soon as scrolling starts (#25)**
  - Where: Documents page on a phone, from the top of the list, scroll down a little and lift the finger.
  - Before: The view buttons left first; search and filters followed and the chevron appeared only later.
  - Expected: The page moves on by itself: buttons, search and filters are gone, the chevron is there and the first
    document is below it. The chevron brings everything back.
