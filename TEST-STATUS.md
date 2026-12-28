# Test status

One entry per change of this fork: where to check it, the behavior before and the expected result. A ticked box means
the change was tested by hand.

- [ ] **Filtered document count and "Reset filters" stay visible (#3)**
  - Where: Documents page, set a filter (for example a tag), then scroll down. Also check with a narrow window or a phone.
  - Before: "N documents (filtered)" and "Reset filters" scrolled away with the documents.
  - Expected: Both stay below the filter bar while only the list scrolls; "Reset filters" resets the filter.

- [ ] **Document count without a filter stays visible (#4)**
  - Where: Documents page without any filter, scroll down. Also check with a narrow window or a phone.
  - Before: "N documents" scrolled away with the documents.
  - Expected: It stays below the filter bar while only the list scrolls.
