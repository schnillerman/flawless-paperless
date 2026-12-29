# Test status

One entry per change of this fork: where to check it, the behavior before and the expected result. A ticked box means
the change was tested by hand.

- [ ] **Start page setting (#1)**
  - Where: Settings, General, Appearance, "Start page": choose "Documents", save, then open the root address of the application (without "/dashboard").
  - Before: The application always opened the dashboard.
  - Expected: It opens the Documents page. With "Dashboard" (the default) it opens the dashboard; the logo and the sidebar links are unchanged.
